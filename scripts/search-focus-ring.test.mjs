import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const css=fs.readFileSync(new URL('../.preview-v2/style.css',import.meta.url),'utf8')
const block=selector=>css.slice(css.indexOf(selector+'{')).match(/\{([^}]*)\}/)[1]
const token=(selector,name)=>block(selector).match(new RegExp(`--${name}:(#[\\da-f]{3,6})\\b`))[1]

function luminance(hex){
  const full=hex.length===4?hex.replace(/[\da-f]/g,'$&$&'):hex
  const [r,g,b]=full.match(/[\da-f]{2}/g).map(pair=>{
    const value=parseInt(pair,16)/255
    return value<=.04045?value/12.92:((value+.055)/1.055)**2.4
  })
  return .2126*r+.7152*g+.0722*b
}
function contrast(a,b){
  const [light,dark]=[luminance(a),luminance(b)].sort((x,y)=>y-x)
  return (light+.05)/(dark+.05)
}

// Scoped to the input so the dialog close button, inside the same .field, keeps only its own ring.
const ring=css.match(/\.field:has\(input:focus-visible\)\{outline:(\d+)px solid var\(--([a-z]+)\);outline-offset:(\d+)px\}/)

test('search fields show an outline ring while their input has keyboard focus',()=>{
  assert.ok(ring,'missing .field:has(input:focus-visible) outline rule')
  assert.ok(Number(ring[1])>=2,'ring is at least 2px wide')
  assert.ok(Number(ring[3])>0,'ring is offset, so it touches the page or panel instead of the resting border')
})

for(const [theme,selector] of [['light',':root'],['dark',':root[data-theme=dark]']])
  test(`search focus ring has at least 3:1 contrast in the ${theme} theme`,()=>{
    assert.ok(ring,'missing focus ring rule')
    for(const surface of ['bg','panel'])
      assert.ok(contrast(token(selector,ring[2]),token(selector,surface))>=3,`${theme} --${ring[2]} on --${surface}`)
  })
