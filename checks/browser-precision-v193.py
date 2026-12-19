#!/usr/bin/env python3
"""Focused WebGL and notebook checks for the five 193 instruments.

Install Python Playwright and Chromium, serve dist, then run e.g.
python checks/browser-precision-v193.py http://127.0.0.1:8793 --labs young prism
Use --chrome for a local Chrome binary. --covers saves 3840 × 2160 PNGs.
The touch contexts emulate viewport/input; they are not real devices.
"""
import argparse
import csv
import io
import json
import os
import struct
import sys
import traceback
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

PARTS = {
    "bridge": ["r1", "r2", "r3", "r4"],
    "induction": ["tube", "coil", "magnet"],
    "solenoid": ["coil", "hall"],
    "young": ["laser", "plate", "screen"],
    "prism": ["source", "optic", "detector"],
}
LEADS = {
    "bridge": ["positive", "negative", "red", "black"],
    "induction": ["red", "black"],
    "solenoid": ["positive", "negative"],
}
CLOSE = {"bridge": "meter", "induction": "coil", "solenoid": "probe", "young": "fringes", "prism": "telescope"}
SEARCH = {"bridge": "cau wheatstone", "induction": "tha nam cham", "solenoid": "đầu dò Hall",
          "young": "khoang van", "prism": "máy quang phổ"}
INITIAL = {
    "bridge": {"r4": 45, "differenceV": .4},
    "induction": {"timeMs": 211, "emfV": 1.14},
    "solenoid": {"currentA": 2, "fieldMicroT": 2513.3},
    "young": {"spacingMm": 2.06, "distanceM": 1.5},
    "prism": {"redDeg": 27.4, "violetDeg": 29.9, "spreadDeg": 2.5},
}
REPEAT = {
    "bridge": {"r4": 60, "differenceV": 0},
    "induction": {"timeMs": 193},
    "solenoid": {"fieldMicroT": -2513.3, "orientation": 180},
    "young": {"spacingMm": 2.75, "distanceM": 2},
    "prism": {"spreadDeg": 0, "dispersion": 0},
}


class Check:
    def __init__(self, browser, args, lab, width):
        self.args, self.lab, self.width = args, lab, width
        self.touch = width < 600
        self.detailed = not args.covers and not args.quick
        self.locale = "en-US" if args.english else "vi-VN"
        self.key = "quanh-practice-" + ("induction-drop" if lab == "induction" else lab) + "-v1"
        self.ctx = browser.new_context(
            viewport={"width": width, "height": 1080 if args.covers else 844 if self.touch else 900},
            device_scale_factor=2 if args.covers else 1, has_touch=self.touch,
            locale=self.locale, accept_downloads=True,
            reduced_motion="reduce" if args.covers or args.reduced else "no-preference",
        )
        self.page = self.ctx.new_page()
        self.page.set_default_timeout(14000)
        self.page.set_default_navigation_timeout(60000)
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("response", self.track_response)
        self.page.on("console", lambda m: self.errors.append(m.text[:320]) if "Could not open the experiment" in m.text else None)
        self.page.on("requestfailed",lambda request: print("Asset request failed",request.url,request.failure,flush=True)
                     if "/l3/" in request.url and "ERR_ABORTED" not in (request.failure or "") else None)
        self.page.add_init_script("""localStorage.setItem('quanh.locale.v1','%s');
        localStorage.setItem('quanh-3d-quality-v1','hd');""" % self.locale)
        self.canvas = self.q("[data-practice-canvas]")
        self.guide = self.q("[data-lab-guide]")
        self.rec = self.action("record")
        self.rows = self.q("#practiceRows tr")
        self.numeric = self.q(".pb-strip b")
        self.log = []

    def track_response(self, resp):
        if resp.status >= 400 and ("/precision-" in resp.url or "/previews/v193/" in resp.url):
            self.errors.append(f"{resp.status} {resp.url}")

    def q(self, css):
        return self.page.locator(css)

    def action(self, name):
        return self.q(f'[data-practice-action="{name}"]')

    def wait(self):
        expect(self.canvas).to_have_attribute("data-bench-busy", "false", timeout=20000)

    def ready(self):
        expect(self.q('[data-tabletop="' + self.lab + '"]')).to_be_visible(timeout=60000)
        expect(self.q('[data-practice-shown="3d"]')).to_be_visible(timeout=60000)
        expect(self.canvas).to_be_visible(timeout=60000)
        self.wait()
        assert self.page.url.split('#')[-1].split('?')[0] == 'lab/' + self.lab
        assert self.q("[data-tabletop] canvas[data-practice-canvas]").count() == 1
        self.check_width()

    def check_width(self):
        size = self.page.evaluate("() => [document.documentElement.scrollWidth,innerWidth]")
        assert size[0] <= size[1]+1, f"overflow {size}"
        r = self.canvas.bounding_box()
        assert r["width"] >= min(self.width - 45, 500) and r["height"] >= 250, r

    def center(self):
        self.canvas.evaluate("(c)=>c.scrollIntoView({block:'center',behavior:'instant'})")
        self.page.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")

    def p(self, name):
        pt = self.canvas.evaluate("""async (c,id)=>{
          const src=performance.getEntriesByType('resource').find(e=>e.name.includes('/l3/practice-three.js?'));
          const mod=await import(src.name);
          if(!mod.practiceInstrumentIds(c).includes(id))throw Error('Missing target '+id);
          const {x,y}=mod.projectPracticeInstrument(c,id);
          return [Math.round(x),Math.round(y)];
        }""", name)
        r = self.canvas.bounding_box()
        assert r["x"] <= pt[0] <= r["x"]+r["width"] and r["y"] <= pt[1] <= r["y"]+r["height"], (name, r, pt)
        return pt

    def touch_at(self, pt):
        if self.touch:
            self.page.touchscreen.tap(*pt)
        else:
            self.page.mouse.click(*pt)

    def tap(self, name, moving=False):
        self.canvas.scroll_into_view_if_needed()
        self.log.append(name)
        self.touch_at(self.p(name))
        if moving and not (self.args.reduced or self.args.covers):
            expect(self.canvas).to_have_attribute("data-bench-busy", "true", timeout=2000)
            expect(self.rec).to_be_disabled()
        self.wait()

    def drag(self, name, dest, test_lock=True):
        self.center()
        self.log.append("drag "+name+" → "+str(dest))
        x, y = self.p(name)
        u, v = self.p(dest) if isinstance(dest, str) else (x+dest[0], y+dest[1])
        self.page.mouse.move(x, y)
        self.page.mouse.down()
        self.page.mouse.move((x+u)/2, (y+v)/2, steps=4)
        if test_lock:
            expect(self.canvas).to_have_attribute("data-bench-busy", "true")
            expect(self.rec).to_be_disabled()
        self.page.mouse.move(u, v, steps=5)
        self.page.mouse.up()
        self.wait()

    def click(self, target):
        if self.touch:
            target.tap()
        else:
            target.click()

    def op(self, code):
        self.log.append(code)
        self.click(self.q(f'[data-op="{code}"]'))
        self.wait()

    def field(self, key, value):
        self.log.append(f"{key}={value}")
        f = self.q(f'[data-field="{key}"]')
        if not f.is_visible():
            self.q('.pb-extra summary').click()
        if f.evaluate("el=>el.tagName") == "SELECT":
            f.select_option(str(value))
        else:
            f.fill(str(value))
            f.press("Tab")
        self.wait()

    def wire(self, key, to):
        self.log.append(key+" → "+to)
        self.q(f'[data-port="{key}"]').select_option(to)
        self.wait()

    def error(self):
        expect(self.guide).to_have_attribute("data-status", "error", timeout=3500)
        expect(self.rec).to_be_disabled()

    def saved(self):
        return self.page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))", self.key)

    def current(self):
        return self.saved()["runs"][-1]["state"]

    def record(self, number, expected):
        self.log.append("record "+str(number))
        expect(self.rec).to_be_enabled(timeout=6000)
        self.click(self.rec)
        expect(self.canvas).to_have_attribute("data-bench-count", str(number), timeout=9000)
        expect(self.rows).to_have_count(number)
        item = self.saved()["runs"][-1]["readings"][-1]
        assert item["state"] == self.current()
        for k, v in expected.items():
            assert item["values"][k] == v, (k, item["values"], v)
        if self.lab == "induction" and number == 2:
            assert item["values"]["emfV"] < 0
        return item["values"]

    def shot(self, suffix):
        if not self.args.output:
            return
        self.center()
        self.page.mouse.move(1, 1)
        self.page.wait_for_timeout(280)
        self.canvas.screenshot(path=self.args.output / f"{self.lab}-{self.width}-{suffix}.png", timeout=40000)

    def mount(self):
        self.center()
        expect(self.rec).to_be_disabled()
        if self.detailed:
            self.op({"young": "lamp", "solenoid": "toggle-current", "induction": "start"}.get(self.lab, "power"))
            self.error()
            if not self.touch:
                self.center()
                name = 'part-'+PARTS[self.lab][0]
                r = self.canvas.bounding_box()
                x,y = self.p(name)
                self.drag(name, (r['x']+35-x, r['y']+46-y))
                self.error()
                self.shot("unassembled")
        for i, item in enumerate(PARTS[self.lab]):
            if i == 0 and self.detailed and not self.touch:
                self.drag("part-"+item, "dock-"+item)
            else:
                self.tap("part-"+item, moving=True)
            expect(self.q(f'[data-part="{item}"]')).to_have_attribute("aria-pressed", "true")
        for i, name in enumerate(LEADS.get(self.lab, [])):
            if i == 0 and self.detailed and not self.touch:
                self.drag('lead-'+name, 'post-'+('P' if self.lab == 'bridge' else 'A'))
            else:
                self.tap("lead-"+name, moving=True)
            assert self.q(f'[data-port="{name}"]').input_value()
        if self.detailed and self.lab in LEADS:
            last = LEADS[self.lab][1]
            self.wire(last, "P" if self.lab == "bridge" else "A")
            self.op({"bridge": "power", "solenoid": "toggle-current", "induction": "start"}[self.lab])
            self.error()
            self.wire(last, "N" if self.lab == "bridge" else "B")

    def align(self, colour, canvas=False):
        self.op(colour)
        if canvas:
            self.tap("prism-dial")
            self.tap("aim-dial")
            self.tap("read")
        else:
            self.op("symmetry")
            self.op("aim")
            self.op("read")
        assert self.current()[colour] is not None, self.current()

    def run_first(self):
        if self.lab == "induction":
            self.tap("release")
            assert self.current()["phase"] == "running"
            expect(self.rec).to_be_disabled()
            if self.detailed:
                self.click(self.q("[data-practice-pause]"))
                self.page.wait_for_timeout(150)
                frozen = self.numeric.all_text_contents()
                self.page.wait_for_timeout(400)
                assert frozen == self.numeric.all_text_contents()
                self.click(self.q("[data-practice-pause]"))
            expect(self.q('[data-op="out"]')).to_be_enabled(timeout=16000)
            self.tap("read")
        else:
            self.tap("power")
            if self.lab == "bridge":
                if self.detailed:
                    self.wire("black", "A")
                    self.op("read")
                    self.error()
                    self.wire("black", "B")
                self.tap("read")
            elif self.lab == "solenoid":
                if self.detailed:
                    self.field("positionCm", 30)
                    self.op("read-probe")
                    self.error()
                    self.op("center")
                self.tap("read")
            elif self.lab == "young":
                if self.detailed:
                    self.field("probeMm", 1)
                    self.op("mark")
                    self.error()
                    self.field("probeMm", 0)
                self.op("mark")
                self.op("right")
                self.op("mark")
            else:
                if self.detailed:
                    self.field("incidenceTenth", 0)
                    self.op("aim")
                    self.error()
                self.align("red", self.detailed and not self.touch)
                expect(self.rec).to_be_disabled()
                self.align("violet")
        expect(self.rec).to_be_enabled()
        self.check_width()

    def repeat(self):
        if self.lab == "bridge":
            if not self.touch:
                self.drag("adjust-r4", (38, 0))
                assert self.current()["r4"] != 45
                expect(self.rec).to_be_disabled()
            self.field("r4", 60)
            self.op("read")
        elif self.lab == "solenoid":
            if not self.touch:
                self.drag("probe-slider", (45, 0))
                assert self.current()["positionCm"] > 0
                self.op("center")
            self.field("orientation", 180)
            self.op("read-probe")
        elif self.lab == "induction":
            if not self.touch:
                self.drag("trace", (-46, 0))
                assert self.current()["sampleMs"] < 211
            self.op("in")
            self.op("read")
        elif self.lab == "young":
            self.op("clear")
            if not self.touch:
                self.drag("screen-distance", (42, 0))
                assert self.current()["distanceCm"] != 150
            self.field("distanceCm", 200)
            self.field("probeMm", 0)
            self.op("mark")
            self.op("left")
            self.op("mark")
        else:
            if not self.touch:
                self.drag("prism-dial", (52, 0))
                assert self.current()["incidenceTenth"] != 400
            self.field("dispersionMils", 0)
            self.align("red")
            self.align("violet")

    def inspect(self):
        self.log.append("inspect")
        self.click(self.q('[data-macro="'+CLOSE[self.lab]+'"]'))
        self.shot("detail")
        expect(self.canvas).to_have_attribute("data-bench-count", "1")
        if self.lab=="young" and not self.touch:
            self.drag("rear-probe", (47, 0))
            assert self.current()["probeUm"] > 2060, self.current()
        self.canvas.focus()
        self.canvas.press("+")
        self.canvas.press("ArrowLeft")
        self.canvas.press("Home")
        self.click(self.q("[data-practice-fit]"))
        self.click(self.q("[data-practice-graph]"))
        expect(self.q("[data-practice-graph]")).to_have_attribute("aria-pressed", "false")
        self.click(self.q("[data-practice-graph]"))
        self.check_width()

    def download(self, name):
        with self.page.expect_download() as saved:
            self.action(name).click()
        return saved.value.path().read_bytes()

    def notebook(self):
        self.log.append("notebook")
        for name in ["prediction", "analysis", "conclusion"]:
            field = self.q('[data-practice-note="'+name+'"]')
            if not field.is_visible():
                field.locator("xpath=ancestor::details/summary").click()
            field.fill(name+" · Quanh Lab")
        self.page.once("dialog", lambda dialog: dialog.accept("Lần 1, đọc tại bàn"))
        self.q("[data-reading-edit]").first.click()
        expect(self.rows.first).to_contain_text("Lần 1, đọc tại bàn")
        raw = self.download("json")
        doc = json.loads(raw)
        csv_rows = list(csv.reader(io.StringIO(self.download("csv").decode("utf-8-sig"))))
        assert len(csv_rows)==3 and csv_rows[1][-1]=="Lần 1, đọc tại bàn"
        assert doc == self.saved()
        assert len(doc["runs"][0]["readings"])==2
        for item, val in doc["runs"][0]["notes"].items():
            assert val == item+" · Quanh Lab"
        self.q("#practiceStudy > summary").click()
        expect(self.q("#practiceStudy .practice-study-content ol li")).to_have_count(3)
        self.action("new").click()
        self.ready()
        expect(self.canvas).to_have_attribute("data-bench-count", "0")
        self.page.once("dialog", lambda dialog: dialog.accept())
        self.q("#practiceImport").set_input_files({"name":"again.json","mimeType":"application/json","buffer":raw})
        expect(self.canvas).to_have_attribute("data-bench-count", "2", timeout=30000)
        assert self.saved()==doc

    def keyboard(self):
        """Exercise ordinary keys, playback isolation and upgrade edge cases."""
        self.log.append("keyboard")
        for i, item in enumerate(PARTS[self.lab]+LEADS.get(self.lab, [])):
            self.canvas.press("Space" if i % 2 else "Enter")
            self.wait()
            if i < len(PARTS[self.lab]):
                expect(self.q(f'[data-part="{item}"]')).to_have_attribute("aria-pressed", "true")
            else:
                assert self.q(f'[data-port="{item}"]').input_value()
        slider = self.q('[data-slide]:enabled').first
        val = slider.input_value()
        slider.press("ArrowRight")
        self.wait()
        assert val != slider.input_value()
        slider.press("ArrowLeft")
        self.wait()
        assert val == slider.input_value()
        self.run_first()
        first = self.record(1, INITIAL[self.lab])
        doc = self.saved()
        loop = self.q("[data-practice-loop]")
        loop.click()
        expect(loop).to_have_attribute("data-replay-status","preview",timeout=7000)
        expect(self.rec).to_be_disabled()
        self.page.wait_for_timeout(870)
        assert self.saved() == doc
        self.canvas.press("Home")
        expect(loop).to_have_attribute("data-replay-status","off")
        self.wait()
        expect(self.rec).to_be_enabled()
        assert self.saved() == doc
        if self.lab == "induction":
            self.log.append("legacy and final event")
            old = {"left":True,"right":True,"red":"A","black":"B","mode":"complete","sampled":True,
                   "settings":{"b":.5,"turns":40,"area":.05,"f":1,"r":50,"t":.25}}
            reading = {"state":old, "recordedAt":"1970-01-01T00:00:00.000Z",
                       "values":{**old["settings"],"emf":6.283185307,"flux":0,"i":.1256637061,"emax":6.283185307}}
            data = json.dumps({"schema":doc["schema"],"labId":self.lab,"runs":[{"state":old,
                "notes":{"prediction":"Cũ","analysis":"","conclusion":""},"readings":[reading],"events":[]}]},ensure_ascii=False)
            test = doc["runs"][-1]
            test["events"] += [test["events"][0]] * (399-len(test["events"]))
            # Leave the lab first. Its pagehide handler flushes the current notebook.
            self.page.goto(self.args.base.rstrip('/')+'/#library',wait_until="domcontentloaded")
            expect(self.q("#search")).to_be_visible()
            self.page.evaluate("""([key,doc,old])=>{
                localStorage.setItem(key,JSON.stringify(doc));
                localStorage.setItem('quanh-practice-induction-v1',old);
            }""",[self.key,doc,data])
            self.page.goto(self.args.base.rstrip('/')+'/#lab/induction',wait_until="domcontentloaded")
            self.ready()
            assert len(self.saved()["runs"][-1]["events"])==399
            assert self.download("previous-practice") == data.encode()
            self.op("start")
            expect(self.q('[data-op="out"]')).to_be_enabled(timeout=18000)
            assert self.current()["phase"]=="complete"
            test = self.saved()["runs"][-1]
            assert len(test["events"])==400 and test["events"][-1]["type"]=="start"
            assert test["readings"][0]["values"]==first
            self.page.reload(wait_until="domcontentloaded")
            self.ready()
            expect(self.rows).to_have_count(1)
            assert self.current()["phase"]=="complete"
        return ["keyboard", "replay", first]

    def cover(self):
        self.log.append("4k")
        self.q("[data-practice-quality]").select_option("4k")
        self.page.mouse.move(1, 1)
        self.page.evaluate("""() => {
          const a=document.querySelector('.practice-three-stage');
          for(const [k,v] of Object.entries({position:'fixed',inset:'0',width:'1920px',height:'1080px',
            'max-height':'none','max-width':'none',margin:'0',padding:'0',border:'none','border-radius':'0',
            'z-index':'999999',background:'#f7fafb'}))a.style.setProperty(k,v,'important');
          window.scrollTo(0,0);
        }""")
        expect(self.canvas).to_have_attribute("data-buffer", "3840×2160", timeout=45000)
        rect = self.canvas.bounding_box()
        assert rect == {"x":0,"y":0,"width":1920,"height":1080},rect
        self.page.wait_for_timeout(1000)
        data=self.canvas.screenshot(path=self.args.output / (self.lab + "-4k.png"), timeout=60000)
        assert struct.unpack('>II',data[16:24])==(3840,2160)
        return self.canvas.get_attribute("data-buffer")

    def start(self):
        url=self.args.base.rstrip('/')+'/'
        if self.args.search:
            self.page.goto(url+"#library", wait_until="domcontentloaded")
            self.q("#search").fill(SEARCH[self.lab],timeout=35000)
            tile=self.q('[data-thumb="'+self.lab+'"]')
            expect(tile).to_be_visible(timeout=20000)
            img=tile.locator('img')
            assert img.get_attribute('src').endswith('/v193/'+self.lab+'.webp')
            img.scroll_into_view_if_needed()
            expect(img).to_have_js_property("naturalWidth",640)
            tile.locator("xpath=ancestor::article").locator("a.card-open").click()
        else:
            self.page.goto(url+"#lab/"+self.lab, wait_until="domcontentloaded")
        self.ready()
        if self.args.keyboard:
            return self.keyboard()
        self.mount()
        self.run_first()
        first=self.record(1, INITIAL[self.lab])
        if self.args.covers:
            return [first, self.cover()]
        self.shot("assembled")
        if self.detailed:
            self.inspect()
        self.repeat()
        second=self.record(2, REPEAT[self.lab])
        if self.detailed:
            self.notebook()
        before=self.saved()
        self.page.reload(wait_until="domcontentloaded")
        self.ready()
        expect(self.rows).to_have_count(2)
        expect(self.canvas).to_have_attribute("data-bench-count", "2")
        assert self.saved()==before
        self.check_width()
        return [first,second]


def main():
    p=argparse.ArgumentParser()
    p.add_argument("base")
    p.add_argument("--chrome",default=os.environ.get("CHROME_PATH"))
    p.add_argument("--output",type=Path)
    p.add_argument("--labs",nargs="+",choices=list(PARTS),default=list(PARTS))
    p.add_argument("--widths",nargs="+",type=int,default=[1366,390,320])
    for flag in ["covers","quick","search","reduced","english","keyboard"]:
        p.add_argument("--"+flag,action="store_true")
    args=p.parse_args()
    if args.covers and not args.output:
        p.error("--covers requires --output")
    if args.output:
        args.output.mkdir(parents=True,exist_ok=True)
    errors=0
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chrome,args=["--enable-unsafe-swiftshader"])
        print("Chrome",browser.version,args.base,flush=True)
        for width in ([1920] if args.covers else args.widths):
            for lab in args.labs:
                run=Check(browser,args,lab,width)
                try:
                    result=run.start()
                    assert not run.errors,run.errors
                    print("PASS",lab,width,run.locale,json.dumps(result,ensure_ascii=False),flush=True)
                except Exception:
                    errors+=1
                    print("FAIL",lab,width,run.locale,run.log,run.errors,flush=True)
                    traceback.print_exc()
                    try:
                        print(run.guide.inner_text(timeout=1200), (run.saved() or {}).get('runs',[{}])[-1].get('state'),flush=True)
                        if args.output:
                            run.page.screenshot(path=args.output/f"{lab}-{width}-error.png")
                    except Exception:
                        pass
                finally:
                    run.ctx.close()
        browser.close()
    return 1 if errors else 0


if __name__=="__main__":
    sys.exit(main())
