"""Логотип: стакан чая на блюдце. Рисует public/icon-*.png"""
from playwright.sync_api import sync_playwright as P
import os
H=os.path.dirname(os.path.abspath(__file__))+'/../public/'
pet=''.join(f'<path transform="rotate({i*30} 256 256)" d="M256 250C214 196 214 120 256 62c42 58 42 134 0 188z" fill="#fff" fill-opacity=".055"/>' for i in range(12))
dots=''.join(f'<ellipse cx="{256+148*__import__("math").cos(i*.3142)}" cy="{408+27*__import__("math").sin(i*.3142)}" rx="11" ry="5.5" fill="#c9341f"/>' for i in range(20))
g="M182 138C182 214 210 226 210 268S178 318 178 372q0 24 24 24h108q24 0 24-24C334 318 302 310 302 268S330 214 330 138z"
S=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="b" cx=".5" cy=".36" r=".8"><stop offset="0" stop-color="#2f6be6"/><stop offset="1" stop-color="#12348f"/></radialGradient>
<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2853c"/><stop offset=".5" stop-color="#cf4a1d"/><stop offset="1" stop-color="#8b1f0e"/></linearGradient>
<linearGradient id="s" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient><clipPath id="c"><path d="{g}"/></clipPath></defs>
<rect width="512" height="512" fill="url(#b)"/>{pet}
<ellipse cx="256" cy="424" rx="176" ry="38" fill="#0b2266" opacity=".45"/><ellipse cx="256" cy="408" rx="176" ry="40" fill="#fff"/>{dots}<ellipse cx="256" cy="402" rx="112" ry="20" fill="#d5e3ee"/>
<path d="{g}" fill="#fff" fill-opacity=".3"/><g clip-path="url(#c)"><rect x="160" y="172" width="192" height="230" fill="url(#t)"/><ellipse cx="256" cy="172" rx="80" ry="11" fill="#ffb066"/><path d="M314 130c0 78-32 92-32 138s36 60 36 130h30V130z" fill="#5e1206" opacity=".22"/></g>
<path d="{g}" fill="none" stroke="#fff" stroke-width="11" stroke-linejoin="round"/>
<path d="M203 160c4 46 20 62 24 92M200 366c1-24 9-38 17-52" stroke="#fff" stroke-opacity=".85" stroke-width="11" stroke-linecap="round" fill="none"/>
<path d="M232 108c-20-20 16-30-2-56M278 108c-20-20 16-30-2-56" stroke="url(#s)" stroke-width="13" stroke-linecap="round" fill="none"/></svg>'''
open(H+'logo.svg','w').write(S)
with P() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
  for n in(512,192,180):
    pg=b.new_page(viewport={'width':n,'height':n});pg.set_content(f'<body style="margin:0">{S}<style>svg{{display:block;width:{n}px}}');pg.screenshot(path=f'{H}icon-{n}.png')
  pg=b.new_page(viewport={'width':760,'height':420})
  pg.set_content(f'<body style="margin:0;background:#dff0ee;display:flex;gap:50px;align-items:center;justify-content:center;height:420px"><div style="width:300px;height:300px;border-radius:68px;overflow:hidden">{S}</div><div style="width:120px;height:120px;border-radius:27px;overflow:hidden">{S}</div><div style="width:60px;height:60px;border-radius:14px;overflow:hidden">{S}</div>')
  pg.screenshot(path='/home/claude/cay-molasi-logotip.png');b.close()
