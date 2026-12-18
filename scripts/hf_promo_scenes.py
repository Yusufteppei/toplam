"""HyperFrames scene generators for the 39-second Toplam promo film."""

from __future__ import annotations

from hf_common import scene_shell

FOREST = "#082D23"
DEEP = "#0C3D2F"
SURFACE = "#103A2D"
PAPER = "#F7F4EC"
CARD = "#FFFDF8"
INK = "#183128"
MUTED = "#6F8179"
MINT = "#72C79E"
CLAY = "#E2A070"
BLUE = "#8FA8C9"
CREAM = "#FFFDF8"


def promo_s1(duration: float) -> str:
    css = f"""
.p1-stage {{
  position: absolute; inset: 0; background: {FOREST}; color: {CREAM}; overflow: hidden;
}}
.p1-left {{
  position: absolute; left: 120px; top: 142px; width: 820px;
}}
.p1-kicker {{
  font-size: 28px; font-weight: 800; letter-spacing: .10em; color: {MINT};
  text-transform: uppercase; margin-bottom: 34px;
}}
.p1-title {{
  font-family: 'Newsreader', serif; font-size: 102px; line-height: .94;
  letter-spacing: -.045em; font-weight: 400; color: {CREAM};
}}
.p1-title .p1-clay {{ color: {CLAY}; }}
.p1-rule {{
  width: 360px; height: 6px; margin-top: 26px; border-radius: 99px;
  background: {CLAY}; transform-origin: left center;
}}
.p1-zero-row {{
  display: flex; align-items: baseline; gap: 24px; margin-top: 58px;
}}
.p1-zero {{
  font-family: 'Newsreader', serif; font-size: 132px; line-height: .8;
  color: {CLAY}; font-weight: 600;
}}
.p1-zero-copy {{
  font-size: 36px; line-height: 1.12; font-weight: 700; color: {CREAM}; max-width: 430px;
}}
.p1-note {{
  margin-top: 30px; font-size: 28px; line-height: 1.35; color: #A9BDB4; max-width: 650px;
}}
.p1-regs {{
  position: absolute; left: 1050px; top: 150px; width: 760px; height: 780px;
}}
.p1-reg {{
  position: absolute; left: 0; width: 760px; height: 202px; padding: 24px 30px;
  background: {SURFACE}; border: 2px solid #2B5747; border-radius: 26px;
  box-shadow: 0 20px 44px rgba(0,0,0,.2); transform-origin: center center;
}}
.p1-reg-a {{ top: 0; }}
.p1-reg-b {{ top: 235px; }}
.p1-reg-c {{ top: 470px; }}
.p1-reg-label {{
  font-size: 28px; font-weight: 800; letter-spacing: .06em; color: #7EA091;
  text-transform: uppercase; margin-bottom: 8px; line-height: 1.1;
}}
.p1-reg-word {{
  font-size: 56px; line-height: 1; font-weight: 800; color: {CREAM};
}}
.p1-reg-foot {{
  display: inline-flex; margin-top: 10px; padding: 5px 11px; border-radius: 999px;
  background: rgba(226,160,112,.16); color: {CLAY}; font-size: 28px; font-weight: 800;
}}
.p1-reg-b .p1-reg-word {{ color: {MINT}; }}
.p1-spine {{
  position: absolute; left: 899px; top: 0; width: 6px; height: 1080px;
  background: {MINT}; transform-origin: center center; opacity: 0;
}}
"""
    markup = f"""
<div class="p1-stage">
  <div class="p1-left">
    <div class="p1-kicker">Facility registers · Nigeria</div>
    <div class="p1-title">Three registers.<br>Three names.<br><span class="p1-clay">No shared total.</span></div>
    <div class="p1-rule"></div>
    <div class="p1-zero-row">
      <div class="p1-zero">0</div>
      <div class="p1-zero-copy">comparable totals across the three facilities</div>
    </div>
    <div class="p1-note">Same condition. Different words. Government cannot see the real burden.</div>
  </div>
  <div class="p1-regs">
    <div class="p1-reg p1-reg-a">
      <div class="p1-reg-label">Lagos · Facility register</div>
      <div class="p1-reg-word">High BP</div>
      <div class="p1-reg-foot">No shared ICD-11 code</div>
    </div>
    <div class="p1-reg p1-reg-b">
      <div class="p1-reg-label">Kano · Facility register</div>
      <div class="p1-reg-word">HTN</div>
      <div class="p1-reg-foot">No shared ICD-11 code</div>
    </div>
    <div class="p1-reg p1-reg-c">
      <div class="p1-reg-label">Enugu · Facility register</div>
      <div class="p1-reg-word">BP 160/100</div>
      <div class="p1-reg-foot">No shared ICD-11 code</div>
    </div>
  </div>
  <div class="p1-spine"></div>
</div>
"""
    js = """
tl.fromTo(".p1-reg-a", { opacity: 0, x: 120 }, { opacity: 1, x: 0, duration: span(.16), ease: "power4.out" }, at(.015));
tl.fromTo(".p1-reg-b", { opacity: 0, x: 120 }, { opacity: 1, x: 0, duration: span(.16), ease: "power4.out" }, at(.08));
tl.fromTo(".p1-reg-c", { opacity: 0, x: 120 }, { opacity: 1, x: 0, duration: span(.16), ease: "power4.out" }, at(.145));
tl.fromTo(".p1-rule", { scaleX: 0 }, { scaleX: 1, duration: span(.10), ease: "power4.out" }, at(.48));
tl.fromTo(".p1-zero", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: span(.12), ease: "power4.out" }, at(.20));
tl.fromTo(".p1-note", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: span(.12), ease: "power3.out" }, at(.28));
tl.to(".p1-reg-label, .p1-reg-word, .p1-reg-foot", { opacity: 0, duration: span(.03), ease: "power2.out" }, at(.79));
tl.to(".p1-reg-a", { x: -528, y: 289, scaleX: .014, scaleY: .44, opacity: .28, duration: span(.14), ease: "power3.inOut" }, at(.80));
tl.to(".p1-reg-b", { x: -528, y: 54, scaleX: .014, scaleY: .44, opacity: .28, duration: span(.14), ease: "power3.inOut" }, at(.80));
tl.to(".p1-reg-c", { x: -528, y: -181, scaleX: .014, scaleY: .44, opacity: .28, duration: span(.14), ease: "power3.inOut" }, at(.80));
tl.set(".p1-spine", { opacity: 1 }, at(.82));
tl.fromTo(".p1-spine", { scaleY: 0 }, { scaleY: 1, duration: span(.16), ease: "power2.inOut" }, at(.82));
"""
    return scene_shell("promo-s1", duration, css, markup, js)


def promo_s2(duration: float) -> str:
    css = f"""
.p2-stage {{
  position: absolute; inset: 0; background: {PAPER}; color: {INK}; overflow: hidden;
}}
.p2-spine {{
  position: absolute; left: 899px; top: 0; width: 6px; height: 1080px; background: {MINT};
}}
.p2-left {{
  position: absolute; left: 120px; top: 150px; width: 700px;
}}
.p2-kicker {{
  font-size: 28px; font-weight: 800; letter-spacing: .09em; color: #176B4C;
  text-transform: uppercase; margin-bottom: 35px;
}}
.p2-title {{
  font-family: 'Newsreader', serif; font-size: 104px; line-height: .93;
  letter-spacing: -.045em; font-weight: 400;
}}
.p2-title .p2-one {{ color: #176B4C; }}
.p2-note {{
  margin-top: 34px; max-width: 650px; font-size: 31px; line-height: 1.34;
  color: #4A6258; font-weight: 600;
}}
.p2-rows {{
  position: absolute; left: 980px; top: 170px; width: 820px; display: flex;
  flex-direction: column; gap: 25px;
}}
.p2-row {{
  background: {CARD}; border: 2px solid #DEDAD0; border-radius: 24px;
  padding: 28px 30px; display: grid; grid-template-columns: 1fr auto 1fr;
  align-items: center; gap: 22px; box-shadow: 0 16px 34px rgba(18,49,40,.08);
}}
.p2-local {{
  font-size: 38px; font-weight: 800; color: {INK};
}}
.p2-arrow {{
  font-size: 40px; color: {CLAY}; font-weight: 700;
}}
.p2-code-wrap {{ display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }}
.p2-code {{
  display: inline-flex; background: #DCEFE6; color: #176B4C; font-size: 30px;
  font-weight: 800; padding: 8px 14px; border-radius: 12px;
}}
.p2-name {{ font-size: 28px; line-height: 1.2; font-weight: 700; color: #3D574D; }}
.p2-foot {{
  position: absolute; left: 980px; top: 812px; width: 820px; padding: 20px 24px;
  border-radius: 18px; background: {FOREST}; color: #D8E8DF; font-size: 28px;
  line-height: 1.3; font-weight: 700;
}}
.p2-flood {{
  position: absolute; left: 760px; top: 430px; width: 400px; height: 220px;
  border-radius: 40px; background: {FOREST}; color: {CREAM}; display: flex;
  align-items: center; justify-content: center; font-family: 'Newsreader', serif;
  font-size: 74px; font-weight: 600; opacity: 0; transform-origin: center center;
}}
"""
    markup = f"""
<div class="p2-stage">
  <div class="p2-spine"></div>
  <div class="p2-left">
    <div class="p2-kicker">WHO ICD-11 · One shared language</div>
    <div class="p2-title">Ten names.<br><span class="p2-one">One code.</span></div>
    <div class="p2-note">Every local term resolves to one comparable code.</div>
  </div>
  <div class="p2-rows">
    <div class="p2-row">
      <div class="p2-local">HIGH BP</div>
      <div class="p2-arrow">→</div>
      <div class="p2-code-wrap"><span class="p2-code">BA00</span><span class="p2-name">Essential hypertension</span></div>
    </div>
    <div class="p2-row">
      <div class="p2-local">MALARIA FEVER</div>
      <div class="p2-arrow">→</div>
      <div class="p2-code-wrap"><span class="p2-code">1F40</span><span class="p2-name">Malaria due to P. falciparum</span></div>
    </div>
    <div class="p2-row">
      <div class="p2-local">PULMONARY TB</div>
      <div class="p2-arrow">→</div>
      <div class="p2-code-wrap"><span class="p2-code">1B10</span><span class="p2-name">Tuberculosis of respiratory system</span></div>
    </div>
  </div>
  <div class="p2-foot">22 priority conditions · extensible to full WHO ICD-11</div>
  <div class="p2-flood" data-layout-allow-overlap data-layout-allow-occlusion>ICD-11</div>
</div>
"""
    js = """
tl.fromTo(".p2-one", { opacity: 0, x: -28 }, { opacity: 1, x: 0, duration: span(.16), ease: "power4.out" }, at(.02));
tl.fromTo(".p2-row:nth-child(1)", { opacity: 0, x: 55 }, { opacity: 1, x: 0, duration: span(.14), ease: "power4.out" }, at(.18));
tl.fromTo(".p2-row:nth-child(2)", { opacity: 0, x: 55 }, { opacity: 1, x: 0, duration: span(.14), ease: "power4.out" }, at(.34));
tl.fromTo(".p2-row:nth-child(3)", { opacity: 0, x: 55 }, { opacity: 1, x: 0, duration: span(.14), ease: "power4.out" }, at(.50));
tl.fromTo(".p2-note", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: span(.12), ease: "power3.out" }, at(.25));
tl.fromTo(".p2-foot", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: span(.13), ease: "power4.out" }, at(.67));
tl.set(".p2-flood", { opacity: 1, scale: .62 }, at(.83));
tl.to(".p2-flood", { scale: 6.8, duration: span(.17), ease: "power3.in" }, at(.83));
"""
    return scene_shell("promo-s2", duration, css, markup, js)


def promo_s3(duration: float) -> str:
    css = f"""
.p3-stage {{
  position: absolute; inset: 0; background: {FOREST}; color: {CREAM}; overflow: hidden;
}}
.p3-kicker {{
  position: absolute; left: 120px; top: 68px; font-size: 24px; font-weight: 800;
  letter-spacing: .11em; color: {MINT}; text-transform: uppercase;
}}
.p3-title {{
  position: absolute; left: 120px; top: 104px; font-family: 'Newsreader', serif;
  font-size: 68px; line-height: 1; font-weight: 400; color: {CREAM};
}}
.p3-facility {{
  position: absolute; left: 120px; top: 230px; width: 620px; height: 560px;
  padding: 34px; border-radius: 26px; background: {SURFACE}; border: 2px solid #2B5747;
  overflow: hidden;
}}
.p3-plane-tag {{
  display: inline-flex; padding: 7px 13px; border-radius: 999px; background: rgba(114,199,158,.14);
  color: {MINT}; font-size: 28px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase;
}}
.p3-facility h2 {{ font-size: 38px; margin-top: 24px; font-weight: 800; color: {CREAM}; }}
.p3-data-row {{
  display: flex; justify-content: space-between; gap: 20px; padding: 17px 0;
  border-bottom: 1px solid #284B3D; font-size: 27px; font-weight: 650; color: #C7D9D0;
}}
.p3-data-row strong {{ color: {CREAM}; font-weight: 800; }}
.p3-safe {{
  position: absolute; inset: 0; padding: 34px; border-radius: 26px;
  background: rgba(16,58,45,.97); border: 3px solid {MINT};
}}
.p3-safe h2 {{ font-size: 38px; margin-top: 24px; margin-bottom: 14px; font-weight: 800; color: {CREAM}; }}
.p3-safe-row {{
  display: flex; justify-content: space-between; padding: 13px 0; border-bottom: 1px solid #284B3D;
  font-size: 26px; color: #C7D9D0; font-weight: 700;
}}
.p3-safe-row strong {{ color: {MINT}; }}
.p3-gate {{
  position: absolute; left: 798px; top: 230px; width: 8px; height: 560px;
  background: {MINT}; box-shadow: 0 0 0 1px rgba(114,199,158,.25);
}}
.p3-gate-label {{
  position: absolute; left: 675px; top: 172px; width: 350px; text-align: center;
  color: {MINT}; font-size: 22px; font-weight: 800; letter-spacing: .07em;
}}
.p3-gov {{
  position: absolute; left: 866px; top: 220px; width: 934px; height: 650px;
  border-radius: 24px; overflow: hidden; background: #0F1512; border: 2px solid #2B5747;
  box-shadow: 0 24px 60px rgba(0,0,0,.25);
}}
.p3-gov img {{
  position: absolute; left: 0; top: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 68% 42%;
}}
.p3-gov-cover {{
  position: absolute; inset: 0; background: #27332F; transform-origin: right center;
}}
.p3-k {{
  position: absolute; right: 46px; bottom: 38px; padding: 16px 22px; border-radius: 14px;
  background: #DCEFE6; color: #123B2E; font-size: 28px; font-weight: 800;
}}
.p3-rules {{
  position: absolute; left: 120px; top: 850px; width: 1680px; padding: 25px 30px;
  border-radius: 20px; background: {SURFACE}; border: 2px solid #2B5747;
  text-align: center; font-size: 30px; font-weight: 800; letter-spacing: .04em;
  color: {CREAM};
}}
.p3-rules span {{ color: {MINT}; margin: 0 12px; }}
"""
    markup = f"""
<div class="p3-stage">
  <div class="p3-kicker">Privacy by architecture</div>
  <div class="p3-title">The map without the names.</div>

  <div class="p3-facility">
    <div class="p3-plane-tag">Facility plane</div>
    <h2>SAMPLE Adaeze Okafor</h2>
    <div class="p3-data-row"><span>Hospital no.</span><strong>LUTH-LAG-26-01088</strong></div>
    <div class="p3-data-row"><span>Date of birth</span><strong>14/06/1990</strong></div>
    <div class="p3-data-row"><span>Residence</span><strong>Mushin, Lagos</strong></div>
    <div class="p3-data-row"><span>Diagnosis</span><strong>High BP → BA00</strong></div>
    <div class="p3-safe">
      <div class="p3-plane-tag">Aggregate fields</div>
      <h2>What crosses the boundary</h2>
      <div class="p3-safe-row"><span>Month</span><strong>2026-12</strong></div>
      <div class="p3-safe-row"><span>Age band</span><strong>30–44</strong></div>
      <div class="p3-safe-row"><span>Sex</span><strong>Female</strong></div>
      <div class="p3-safe-row"><span>LGA</span><strong>Mushin</strong></div>
      <div class="p3-safe-row"><span>ICD-11</span><strong>BA00</strong></div>
    </div>
  </div>

  <div class="p3-gate"></div>
  <div class="p3-gate-label">AGGREGATION GATE</div>

  <div class="p3-gov" data-layout-allow-overflow>
    <img src="assets/captures/admin-overview-dark-1920.png" alt="">
    <div class="p3-gov-cover"></div>
    <div class="p3-k">k=5 · 41 cells withheld</div>
  </div>

  <div class="p3-rules">NO NAMES <span>·</span> NO HOSPITAL NUMBERS <span>·</span> NO DATES OF BIRTH</div>
</div>
"""
    js = """
tl.to(".p3-facility > .p3-plane-tag, .p3-facility > h2, .p3-facility > .p3-data-row", { opacity: 0, duration: span(.04), ease: "power2.out" }, at(.12));
tl.fromTo(".p3-safe", { scaleX: 0 }, { scaleX: 1, duration: span(.18), ease: "power3.inOut" }, at(.16));
tl.fromTo(".p3-safe-row", { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: span(.09), stagger: span(.025), ease: "power3.out" }, at(.25));
tl.to(".p3-gov-cover", { scaleX: 0, duration: span(.18), ease: "power3.inOut" }, at(.22));
tl.fromTo(".p3-gov img", { scale: 1.06, x: 28 }, { scale: 1, x: 0, duration: span(.24), ease: "power2.out" }, at(.26));
tl.fromTo(".p3-rules", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: span(.15), ease: "power4.out" }, at(.40));
tl.fromTo(".p3-k", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: span(.11), ease: "power4.out" }, at(.76));
"""
    return scene_shell("promo-s3", duration, css, markup, js)


def promo_s4(duration: float) -> str:
    css = f"""
.p4-stage {{
  position: absolute; inset: 0; background: {PAPER}; color: {INK}; overflow: hidden;
}}
.p4-beat {{
  position: absolute; inset: 0;
}}
.p4-a {{
  padding: 110px 120px;
}}
.p4-kicker {{
  font-size: 28px; font-weight: 800; letter-spacing: .09em; color: #176B4C;
  text-transform: uppercase; margin-bottom: 24px;
}}
.p4-a h2, .p4-b h2 {{
  font-family: 'Newsreader', serif; font-size: 72px; line-height: .98; font-weight: 400;
  letter-spacing: -.04em; max-width: 760px;
}}
.p4-a-copy {{
  margin-top: 34px; max-width: 640px; font-size: 31px; line-height: 1.35; color: #4A6258; font-weight: 600;
}}
.p4-sync-card {{
  position: absolute; right: 120px; top: 185px; width: 720px; height: 610px;
  border-radius: 28px; background: #15201B; border: 2px solid #2A3933; overflow: hidden;
}}
.p4-sync-head {{
  display: flex; justify-content: space-between; align-items: center; padding: 32px 36px;
  border-bottom: 1px solid #2A3933; color: #EDF4EF; font-size: 28px; font-weight: 800;
}}
.p4-pill {{
  padding: 8px 14px; border-radius: 999px; font-size: 28px; font-weight: 800;
}}
.p4-pill.off {{ background: rgba(229,185,92,.15); color: #E5B95C; }}
.p4-sync-body {{
  position: absolute; inset: 100px 0 0 0; padding: 46px 40px;
}}
.p4-queue-row {{
  display: grid; grid-template-columns: 1fr auto; gap: 20px; align-items: center;
  padding: 25px 24px; border-radius: 18px; background: #1B2B25; border: 1px solid #2A3933;
}}
.p4-queue-row strong {{ font-size: 29px; color: #EDF4EF; display: block; }}
.p4-queue-row small {{ font-size: 28px; color: #91A49B; display: block; margin-top: 7px; }}
.p4-status {{
  padding: 8px 12px; border-radius: 10px; font-size: 28px; font-weight: 800;
  background: rgba(229,185,92,.15); color: #E5B95C;
}}
.p4-metric {{
  margin-top: 48px; font-family: 'Newsreader', serif; font-size: 96px; line-height: .9;
  color: {MINT};
}}
.p4-metric-label {{
  font-size: 29px; font-weight: 700; color: #C7D9D0; margin-top: 10px;
}}
.p4-sync-note {{
  margin-top: 42px; font-size: 28px; line-height: 1.35; color: #9FB5AA; font-weight: 600;
}}
.p4-b {{
  padding: 100px 110px; opacity: 0;
}}
.p4-sheet {{
  position: absolute; left: 110px; top: 290px; width: 790px; height: 410px;
  border-radius: 20px; overflow: hidden; border: 2px solid #D8D4C9; background: #fff;
  box-shadow: 0 18px 44px rgba(18,49,40,.12);
}}
.p4-sheet img {{
  width: 100%; height: 100%; object-fit: cover; object-position: 50% 48%;
}}
.p4-scan {{
  position: absolute; left: 110px; top: 290px; width: 790px; height: 7px;
  background: #176B4C; box-shadow: 0 0 0 8px rgba(23,107,76,.12); opacity: 0;
}}
.p4-b h2 {{
  position: absolute; left: 970px; top: 155px; max-width: 760px;
}}
.p4-b-rows {{
  position: absolute; left: 970px; top: 355px; width: 820px; display: flex;
  flex-direction: column; gap: 18px;
}}
.p4-ocr-row {{
  display: grid; grid-template-columns: 1.25fr .9fr auto; gap: 18px; align-items: center;
  padding: 21px 24px; background: {CARD}; border: 2px solid #DEDAD0; border-radius: 18px;
}}
.p4-ocr-row strong {{ font-size: 28px; color: {INK}; }}
.p4-ocr-row span {{ font-size: 28px; color: #536A60; font-weight: 700; }}
.p4-ocr-code {{
  padding: 8px 12px; border-radius: 10px; background: #DCEFE6; color: #176B4C;
  font-size: 28px; font-weight: 800;
}}
.p4-c {{
  background: {FOREST}; color: {CREAM}; padding: 90px 120px; opacity: 0;
}}
.p4-c .p4-kicker {{ color: {MINT}; }}
.p4-c h2 {{
  font-family: 'Newsreader', serif; font-size: 72px; line-height: 1; font-weight: 400;
  letter-spacing: -.04em; color: {CREAM};
}}
.p4-signals {{
  display: flex; flex-direction: column; gap: 21px; margin-top: 42px;
}}
.p4-signal {{
  display: grid; grid-template-columns: 1fr auto; gap: 28px; align-items: center;
  padding: 28px 32px; border-radius: 22px; background: {SURFACE}; border: 2px solid #2B5747;
}}
.p4-signal strong {{ font-size: 34px; color: {CREAM}; display: block; }}
.p4-signal small {{ font-size: 28px; color: #A9BDB4; display: block; margin-top: 8px; }}
.p4-delta {{
  font-size: 44px; font-weight: 800; white-space: nowrap;
}}
.p4-delta.up {{ color: {CLAY}; }}
.p4-delta.down {{ color: {BLUE}; }}
.p4-c-foot {{
  margin-top: 26px; font-size: 28px; font-weight: 700; color: #A9BDB4;
}}
"""
    markup = f"""
<div class="p4-stage">
  <div class="p4-beat p4-a">
    <div class="p4-kicker">Resilience</div>
    <h2>The network drops.<br>The record doesn't.</h2>
    <div class="p4-a-copy">Every submission is saved on this device before the network is contacted.</div>
    <div class="p4-sync-card">
      <div class="p4-sync-head">
        <span>Sync Centre</span>
        <span class="p4-pill off">OFFLINE</span>
      </div>
      <div class="p4-sync-body">
        <div class="p4-queue-row">
          <div>
            <strong>SAMPLE Adaeze Okafor</strong>
            <small>LUTH-LAG-26-01088 · 1F40</small>
          </div>
          <span class="p4-status">Pending</span>
        </div>
        <div class="p4-metric">1</div>
        <div class="p4-metric-label">record queued on this device</div>
        <div class="p4-sync-note">Stable ID · auto-syncs on reconnect</div>
      </div>
    </div>
  </div>

  <div class="p4-beat p4-b">
    <div class="p4-kicker" style="position:absolute;left:970px;top:100px;margin:0;">Printed registers</div>
    <h2>A photograph becomes structured rows.</h2>
    <div class="p4-sheet">
      <img src="assets/sample-register.png" alt="">
    </div>
    <div class="p4-scan"></div>
    <div class="p4-b-rows">
      <div class="p4-ocr-row"><strong>SAMPLE Adaeze Okafor</strong><span>Malaria fever</span><span class="p4-ocr-code">1F40</span></div>
      <div class="p4-ocr-row"><strong>SAMPLE Musa Ibrahim</strong><span>High BP</span><span class="p4-ocr-code">BA00</span></div>
      <div class="p4-ocr-row"><strong>SAMPLE Ngozi Eze</strong><span>Typhoid fever</span><span class="p4-ocr-code">1A07</span></div>
    </div>
  </div>

  <div class="p4-beat p4-c">
    <div class="p4-kicker">Consented context</div>
    <h2>What is shaping the disease.</h2>
    <div class="p4-signals">
      <div class="p4-signal">
        <div><strong>HIV disease × New sexual partner: Yes</strong><small>40 of 98 responses · national share 16.7%</small></div>
        <div class="p4-delta up">+24.1 pp</div>
      </div>
      <div class="p4-signal">
        <div><strong>Depression × 7–8 hours sleep</strong><small>55 of 262 responses · national share 46.3%</small></div>
        <div class="p4-delta down">−25.3 pp</div>
      </div>
    </div>
    <div class="p4-c-foot">Observed · not causal · national k≥10</div>
  </div>
</div>
"""
    js = """
tl.fromTo(".p4-a h2", { x: -24 }, { x: 0, duration: span(.12), ease: "power4.out" }, at(.01));
tl.fromTo(".p4-sync-card", { x: 40 }, { x: 0, duration: span(.14), ease: "power4.out" }, at(.02));
tl.to(".p4-a", { opacity: 0, x: -.04 * 1920, duration: span(.07), ease: "power3.in" }, at(.31));
tl.to(".p4-b", { opacity: 1, duration: span(.04), ease: "power2.out" }, at(.33));
tl.fromTo(".p4-b h2", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: span(.11), ease: "power4.out" }, at(.34));
tl.fromTo(".p4-b-rows .p4-ocr-row", { opacity: 0, x: 35 }, { opacity: 1, x: 0, duration: span(.08), stagger: span(.04), ease: "power4.out" }, at(.41));
tl.set(".p4-scan", { opacity: 1 }, at(.38));
tl.fromTo(".p4-scan", { y: 0 }, { y: 400, duration: span(.22), ease: "power2.inOut" }, at(.38));
tl.to(".p4-b", { opacity: 0, duration: span(.05), ease: "power2.in" }, at(.60));
tl.to(".p4-c", { opacity: 1, duration: span(.05), ease: "power2.out" }, at(.62));
tl.fromTo(".p4-c h2", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: span(.10), ease: "power4.out" }, at(.64));
tl.fromTo(".p4-signal", { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: span(.09), stagger: span(.05), ease: "power4.out" }, at(.69));
tl.fromTo(".p4-c-foot", { opacity: 0 }, { opacity: 1, duration: span(.08), ease: "power2.out" }, at(.78));
"""
    return scene_shell("promo-s4", duration, css, markup, js)


def promo_s5(duration: float) -> str:
    css = f"""
.p5-stage {{
  position: absolute; inset: 0; background: {FOREST}; color: {CREAM}; overflow: hidden;
}}
.p5-claim {{
  position: absolute; inset: 0; padding: 102px 120px;
}}
.p5-kicker {{
  font-size: 28px; font-weight: 800; letter-spacing: .09em; color: {MINT};
  text-transform: uppercase; margin-bottom: 26px;
}}
.p5-claim h1 {{
  font-family: 'Newsreader', serif; font-size: 94px; line-height: .94;
  letter-spacing: -.045em; font-weight: 400; max-width: 860px; color: {CREAM};
}}
.p5-claim h1 span {{ color: {MINT}; }}
.p5-built {{
  margin-top: 32px; font-family: 'Newsreader', serif; font-size: 56px; color: {CLAY};
  font-weight: 400;
}}
.p5-bars-card {{
  position: absolute; right: 120px; top: 190px; width: 690px; padding: 36px;
  background: {SURFACE}; border: 2px solid #2B5747; border-radius: 26px;
}}
.p5-bars-card h3 {{ font-size: 28px; font-weight: 800; color: #9FB5AA; margin-bottom: 26px; }}
.p5-bar-row {{
  display: grid; grid-template-columns: 1fr auto; gap: 14px; margin-bottom: 28px;
}}
.p5-bar-row strong {{ font-size: 28px; font-weight: 800; color: {CREAM}; }}
.p5-bar-row span {{ font-size: 28px; font-weight: 700; color: #C7D9D0; }}
.p5-track {{
  grid-column: 1 / -1; height: 14px; background: #1F342C; border-radius: 99px; overflow: hidden;
}}
.p5-fill {{
  height: 100%; background: {MINT}; border-radius: inherit; transform-origin: left center;
}}
.p5-end {{
  position: absolute; inset: 0; background: {FOREST}; display: flex;
  flex-direction: column; align-items: center; justify-content: center; opacity: 0;
}}
.p5-lockup {{
  display: flex; align-items: center; gap: 34px;
}}
.p5-mark {{ width: 120px; height: 120px; }}
.p5-word {{
  font-family: 'Newsreader', serif; font-size: 132px; line-height: 1.02;
  font-weight: 600; color: {CREAM}; letter-spacing: -.035em; overflow: visible;
  padding: .04em 0 .09em;
}}
.p5-tagline {{
  margin-top: 42px; font-family: 'Newsreader', serif; font-size: 56px;
  color: {MINT}; text-align: center;
}}
.p5-subline {{
  margin-top: 24px; font-size: 28px; color: #9FB5AA; font-weight: 650;
}}
"""
    markup = f"""
<div class="p5-stage">
  <div class="p5-claim">
    <div class="p5-kicker">One national picture</div>
    <h1>One comparable<br><span>national picture.</span></h1>
    <div class="p5-built">Built for Nigeria.</div>
    <div class="p5-bars-card">
      <h3>REPORTED IN THE DEMO AGGREGATE</h3>
      <div class="p5-bar-row"><strong>Malaria</strong><span>2,301 · 1F40</span><div class="p5-track"><div class="p5-fill" style="width:100%;"></div></div></div>
      <div class="p5-bar-row"><strong>Hypertension</strong><span>1,450 · BA00</span><div class="p5-track"><div class="p5-fill" style="width:63%;"></div></div></div>
      <div class="p5-bar-row"><strong>Type 2 diabetes</strong><span>878 · 5A11</span><div class="p5-track"><div class="p5-fill" style="width:38%;"></div></div></div>
      <div class="p5-bar-row"><strong>Pneumonia</strong><span>581 · CA40</span><div class="p5-track"><div class="p5-fill" style="width:25%;"></div></div></div>
    </div>
  </div>
  <div class="p5-end">
    <div class="p5-lockup">
      <img class="p5-mark" src="assets/logo-mark.svg" alt="Toplam">
      <div class="p5-word">toplam</div>
    </div>
    <div class="p5-tagline">Every case counted. No one exposed.</div>
    <div class="p5-subline">Built for Nigeria's health institutions</div>
  </div>
</div>
"""
    js = """
tl.set(".p5-end", { opacity: 0 }, 0);
tl.fromTo(".p5-claim h1", { y: 18 }, { y: 0, duration: span(.11), ease: "power4.out" }, at(.01));
tl.fromTo(".p5-built", { x: -18 }, { x: 0, duration: span(.09), ease: "power4.out" }, at(.05));
tl.fromTo(".p5-bars-card", { x: 32 }, { x: 0, duration: span(.12), ease: "power4.out" }, at(.03));
tl.fromTo(".p5-fill", { scaleX: 0 }, { scaleX: 1, duration: span(.15), stagger: span(.025), ease: "power4.out" }, at(.07));
tl.to(".p5-claim", { opacity: 0, y: -18, duration: span(.08), ease: "power3.in" }, at(.32));
tl.set(".p5-end", { opacity: 1 }, at(.36));
tl.fromTo(".p5-mark", { scale: .72, opacity: 0 }, { scale: 1, opacity: 1, duration: span(.10), ease: "power4.out" }, at(.38));
tl.fromTo(".p5-word", { scaleX: 0 }, { scaleX: 1, duration: span(.11), ease: "power4.out" }, at(.42));
tl.fromTo(".p5-tagline", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: span(.10), ease: "power4.out" }, at(.52));
tl.fromTo(".p5-subline", { opacity: 0 }, { opacity: 1, duration: span(.08), ease: "power2.out" }, at(.60));
"""
    return scene_shell("promo-s5", duration, css, markup, js)
