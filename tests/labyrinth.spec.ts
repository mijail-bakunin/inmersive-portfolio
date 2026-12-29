import { test, expect } from '@playwright/test'
import { progressFromPosition } from '../src/experience/transition'

test('keyboard walks and reverses without jumping between rooms', async ({page}) => {
  await page.goto('/?scene=1&measure')
  await expect(page.locator('main')).toHaveAttribute('data-state','ready',{timeout:60_000})
  const position=()=>page.locator('canvas').getAttribute('data-offset').then(Number)
  await expect.poll(position).toBeCloseTo(.91,2)
  const start=await position()
  await page.keyboard.press('ArrowRight')
  await expect.poll(position).toBeGreaterThan(start+.001)
  const forward=await position()
  await page.keyboard.press('ArrowLeft')
  await expect.poll(position).toBeLessThan(forward-.001)
  await page.keyboard.down('d')
  await page.waitForTimeout(150)
  await page.keyboard.up('d')
  await expect(page.locator('main')).toHaveAttribute('data-scene','1')
  await page.evaluate(p=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),progressFromPosition(1.9))
  await expect.poll(position).toBeGreaterThan(1.85)
  await page.keyboard.press('ArrowUp')
  await expect.poll(position).toBeLessThan(1.9)
})

test.describe('touch and reflection', () => {
  test.use({viewport:{width:390,height:844},hasTouch:true})
  test('swiping walks and the camera requires consent', async ({page}) => {
    await page.goto('/?scene=1&measure')
    await expect(page.locator('main')).toHaveAttribute('data-state','ready')
    const position=()=>page.locator('canvas').getAttribute('data-offset').then(Number)
    await expect.poll(position).toBeCloseTo(.91,2)
    const before=await position()
    const stage=page.locator('.stage')
    await stage.dispatchEvent('pointerdown',{pointerType:'touch',pointerId:1,clientX:170,clientY:600})
    await stage.dispatchEvent('pointermove',{pointerType:'touch',pointerId:1,clientX:170,clientY:450})
    await stage.dispatchEvent('pointerup',{pointerType:'touch',pointerId:1})
    await expect.poll(position).toBeGreaterThan(before)
    await page.evaluate(p=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),progressFromPosition(1.77))
    const dialog=page.getByRole('dialog',{name:'The reflection'})
    await expect(dialog).toBeHidden()
    await page.getByRole('button',{name:'The reflection'}).click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button',{name:'Continue without camera'}).click()
    await expect(dialog).toBeHidden()
  })
  test('live camera stops when leaving the passage', async ({page}) => {
    await page.addInitScript(()=>{
      Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{
        document.body.dataset.cameraCalls='1'
        const canvas=document.createElement('canvas'); canvas.width=canvas.height=256
        const ctx=canvas.getContext('2d')!
        const draw=()=>{ctx.fillStyle='#c89070';ctx.fillRect(0,0,256,256)}
        draw()
        const media=canvas.captureStream(15), timer=window.setInterval(draw,60)
        const track=media.getVideoTracks()[0]!, stop=track.stop.bind(track)
        track.stop=()=>{clearInterval(timer);stop();document.body.dataset.cameraStopped='true'}
        return media
      }})
    })
    await page.goto('/?scene=1&measure')
    await expect(page.locator('main')).toHaveAttribute('data-state','ready')
    await page.evaluate(p=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),progressFromPosition(1.77))
    await page.getByRole('button',{name:'The reflection'}).click()
    await expect(page.locator('body')).not.toHaveAttribute('data-camera-calls','1')
    await page.getByRole('button',{name:'Enable camera'}).click()
    await expect(page.getByRole('dialog',{name:'The reflection'})).toBeHidden()
    await expect(page.locator('body')).toHaveAttribute('data-camera-calls','1')
    await page.locator('.rail button').nth(2).click()
    await expect(page.locator('body')).toHaveAttribute('data-camera-stopped','true')
  })
})
