#!/usr/bin/env python3
"""Acceptance test for the v188 real-air-table circular orbit bench."""
import argparse
import base64
import json
import os
from pathlib import Path
import runpy
from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]

def near(a, b, eps=1e-6):
    assert abs(a-b) <= eps, (a, b)

def exercise(bench):
    expect(bench.shell.locator("[data-lab-guide]")).to_have_count(1)
    bench.tap("flight-start")
    bench.check_gate("Gắn thiên thể")
    for part in ("host", "launcher", "gate"):
        bench.tap("flight-"+part) if part != "gate" else bench.drag("flight-gate", "flight-gate-slot")
        assert bench.state()["fitted"][part]
    bench.tap("flight-start")
    bench.check_gate("Đặt mốc")
    bench.tap("flight-zero")
    assert bench.state()["zero"]
    bench.field("[data-kepler-field=velocity]", 0)
    bench.tap("flight-start")
    bench.check_gate("lệch khỏi quỹ đạo tròn")
    bench.tap("flight-tune")
    bench.tap("flight-start")
    first=bench.measure(1)
    near(first["speed"], 7.546, .002)
    assert first["period"] > 90 and first["acc"] > 0
    bench.field("[data-kepler-field=radius]", 14000)
    bench.tap("flight-tune")
    bench.tap("flight-start")
    second=bench.measure(2)
    assert second["speed"] < first["speed"]
    near(second["period"], first["period"]*2**1.5, .05)
    out=os.environ.get("LAB_SCREENSHOTS")
    if out and bench.page.viewport_size["width"] >= 1000:
        data=bench.canvas.evaluate("c=>{const t=document.createElement('canvas');t.width=640;t.height=400;const x=t.getContext('2d'),w=c.height*1.6;x.imageSmoothingQuality='high';x.drawImage(c,(c.width-w)/2,0,w,c.height,0,0,640,400);return t.toDataURL('image/webp',.95)}")
        Path(out).mkdir(parents=True,exist_ok=True)
        (Path(out)/"orbit.webp").write_bytes(base64.b64decode(data.split(',',1)[1]))
    with bench.page.expect_download() as exported:
        bench.key("[data-practice-action=json]")
    payload=json.loads(Path(exported.value.path()).read_text(encoding="utf-8"))
    assert (payload.get("id") or payload.get("labId") or payload.get("experiment")) in (None,"orbit")
    assert payload.get("runs") and payload["runs"][0].get("readings")
    bench.page.reload(wait_until="domcontentloaded")
    bench.ready()
    assert bench.page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
    assert not bench.errors, bench.errors

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium, headless=True, args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        try:
            widths=(3840,1366,390,320) if os.environ.get("LAB_SCREENSHOTS") else (1366,390,320)
            for width in widths:
                bench=Motion(browser,args.url,"orbit",width)
                try:
                    exercise(bench)
                    print(f"PASS orbit v188 3D {width}px: air-table guide, assembly, circular readings, JSON and reload", flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()

if __name__ == "__main__": main()
