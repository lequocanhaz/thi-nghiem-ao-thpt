#!/usr/bin/env python3
"""Acceptance test for the v186 vertical-circle classroom bench."""
import argparse
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
import runpy

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]

def observe(bench):
    bench.tap("vertical-start")
    bench.check_gate("Móc dây vào trục")
    bench.drag("vertical-cord", "vertical-cord-slot")
    bench.tap("vertical-start")
    bench.check_gate("Gắn quả nặng")
    bench.drag("vertical-load", "vertical-load-slot")
    bench.tap("vertical-start")
    bench.check_gate("Gắn cảm biến")
    bench.drag("vertical-probe", "vertical-probe-slot")
    bench.tap("vertical-zero")
    bench.tap("vertical-start")
    taut = bench.measure(1)
    assert taut["tensionN"] == 15.19 and taut["cordMode"] == 1
    bench.field("[data-vc-setting=speed]", 2)
    bench.tap("vertical-start")
    slack = bench.measure(2)
    assert slack["tensionN"] == 0 and slack["cordMode"] == -1
    with bench.page.expect_download() as exported:
        bench.key("[data-practice-action=json]")
    assert "vertical_circle" in Path(exported.value.path()).read_text(encoding="utf-8")
    bench.page.reload(wait_until="domcontentloaded")
    bench.ready()
    assert bench.page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
    assert not bench.errors, bench.errors

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    args=parser.parse_args()
    with sync_playwright() as play:
        browser=play.chromium.launch(executable_path=args.chromium,headless=True,
            args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        try:
            for width in (1366,390,320):
                bench=Motion(browser,args.url,"vertical_circle",width)
                try:
                    expect(bench.shell.locator("[data-lab-guide]")).to_have_count(1)
                    observe(bench)
                    print(f"PASS vertical_circle v186 3D {width}px: real-bench guide, assembly, taut/slack readings, JSON and reload",flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()

if __name__=="__main__":
    main()
