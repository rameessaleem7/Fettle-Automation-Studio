import re,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
SRC=os.path.join(HERE,'..','invoice-chaser','reel.html')
src=open(SRC).read()
head=src[:src.index('<div id="stage">')]
tail=src[src.index('<script>'):]
brand=src[src.index('<!-- brand header (always) -->'):src.index('<!-- S0')]

def el(cls,tin,tout,style,inner,extra=''):
    o=f' data-out="{tout}"' if tout else ''
    return f'<div class="abs {cls} el" data-in="{tin}"{o} {extra} style="{style}">{inner}</div>\n'
def node(top,n,title,desc,tin,tout,kind='panel',style=''):
    if kind=='panel':
        inner=f'<div class="n">{n}</div><div><div class="t">{title}</div><div class="d">{desc}</div></div>'
        return el('node panel',tin,tout,f'top:{top}px;{style}',inner)
    inner=f'<div class="n" style="color:#9a6e12">{n}</div><div><div class="t">{title}</div><div class="d" style="color:var(--muted)">{desc}</div></div>'
    return el('node card',tin,tout,f'top:{top}px;{style}',inner)
def link(top,h,tin,tout): return el('link',tin,tout,f'top:{top}px;height:{h}px','')
def build(path,title,T,body):
    h=head.replace('Fettle reel: invoice chaser',title)
    t=tail.replace('const TOTAL=43;',f'const TOTAL={T};')
    open(path,'w').write(h+'<div id="stage">\n'+brand+body+'<div id="bar" class="abs"></div>\n</div>\n\n'+t)
