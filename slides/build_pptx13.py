"""Build the animated PPTX: one full-bleed, auto-playing 60 fps clip per slide.

Usage: python3 build_pptx.py <clips_dir> <posters_dir> <notes.py> <out.pptx>
Each clip's first frame equals the previous slide's last frame, so the poster
(first frame) makes every slide change seamless. Clips start automatically and
hold on their last frame; the presenter clicks to advance.
"""
import copy, importlib.util, io, os, re, shutil, subprocess, sys, tempfile, zipfile
from lxml import etree
from pptx import Presentation
from pptx.util import Emu

clips_dir, posters_dir, notes_path, out_path = sys.argv[1:5]
IDS = [f"v2-s{i:02d}" for i in range(1, 14)]

spec = importlib.util.spec_from_file_location("notes", notes_path)
nm = importlib.util.module_from_spec(spec); spec.loader.exec_module(nm)
NOTES = [n[2] for n in nm.NOTES]
assert len(NOTES) == 13

NS = ('xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
      'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"')
TIMING = """<p:timing {ns}><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>
<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>
<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>
<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>
<p:par><p:cTn id="5" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="afterEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>
<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="6" dur="{dur}" fill="hold"/><p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:cmd>
</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn>
<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>
<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>
<p:video><p:cMediaNode vol="80000"><p:cTn id="7" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cMediaNode></p:video>
</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>"""
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"


def dur_ms(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                   "-of", "csv=p=0", path]).decode().strip()
    return int(round(float(out) * 1000))


prs = Presentation()
prs.slide_width, prs.slide_height = Emu(12192000), Emu(6858000)
blank = prs.slide_layouts[6]
tmp = tempfile.mkdtemp()

for i, cid in enumerate(IDS):
    clip = os.path.join(clips_dir, cid + ".mp4")
    poster = os.path.join(tmp, cid + ".png")
    # poster = the clip's own first frame (= previous slide's final frame)
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-i", clip, "-frames:v", "1", poster])
    s = prs.slides.add_slide(blank)
    mv = s.shapes.add_movie(clip, 0, 0, prs.slide_width, prs.slide_height,
                            poster_frame_image=poster, mime_type="video/mp4")
    mv.name = f"Slide {i + 1} animation"
    sld = s._element
    for t in sld.findall(P + "timing"):
        sld.remove(t)
    timing = etree.fromstring(TIMING.format(ns=NS, dur=dur_ms(clip), spid=mv.shape_id))
    ext = sld.find(P + "extLst")
    if ext is not None:
        ext.addprevious(timing)
    else:
        sld.append(timing)
    s.notes_slide.notes_text_frame.text = NOTES[i]

prs.save(out_path)

# Hide PowerPoint's hover media controls in slide show (presProps p14:showMediaCtrls = 0)
src = out_path + ".tmp"
shutil.move(out_path, src)
with zipfile.ZipFile(src) as zi, zipfile.ZipFile(out_path, "w") as zo:
    for item in zi.infolist():
        data = zi.read(item.filename)
        if item.filename == "ppt/presProps.xml":
            x = data.decode()
            ctrl = ('<p:showPr showNarration="1"><p:extLst><p:ext uri="{2FDB2607-1784-4EEB-B798-7EB5836EED8A}">'
                    '<p14:showMediaCtrls xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" val="0"/>'
                    '</p:ext></p:extLst></p:showPr>')
            if "<p:showPr" not in x:
                x = re.sub(r"(<p:presentationPr[^>]*>)", r"\1" + ctrl, x, count=1)
                # keep schema order: showPr must come first; it is inserted right after the root tag
            data = x.encode()
        # media is already compressed: store it, deflate the XML
        comp = zipfile.ZIP_STORED if item.filename.endswith((".mp4", ".png")) else zipfile.ZIP_DEFLATED
        zo.writestr(item, data, compress_type=comp)
os.remove(src)
print("saved", out_path, round(os.path.getsize(out_path) / 1e6, 1), "MB")
