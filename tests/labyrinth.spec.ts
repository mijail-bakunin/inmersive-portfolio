import { test, expect } from '@playwright/test'
import { room, progressFromPosition } from '../src/experience/transition'

test('the passage follows normal navigation in both directions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?scene=' + room.labyrinth)
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.labyrinth))
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.entrance))
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.labyrinth))
  await expect(page.locator('.lab-skip, .lab-caption, dialog[open]')).toHaveCount(0)
})

test('keyboard traverses and reverses inside the passage', async ({ page }) => {
  await page.goto('/?scene=1&measure')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready')
  const position=()=>page.locator('canvas').getAttribute('data-offset').then(Number)
  await expect.poll(position).toBeCloseTo(1, 2)
  await page.keyboard.press('ArrowDown')
  await expect.poll(position).toBeGreaterThan(1.10)
  await page.keyboard.press('ArrowDown')
  await expect.poll(position).toBeGreaterThan(1.21)
  await page.keyboard.press('ArrowUp')
  await expect.poll(position).toBeLessThan(1.13)
  await page.evaluate(p=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),progressFromPosition(1.9))
  await expect.poll(position).toBeGreaterThan(1.85)
  await page.keyboard.press('ArrowUp')
  await expect.poll(position).toBeLessThan(1.81)
})

test.describe('mobile reflection', () => {
  test.use({viewport:{width:390,height:844},hasTouch:true})
  test('camera is opt-in and can be skipped', async ({page}) => {
    await page.addInitScript(()=>{
      Object.defineProperty(navigator.mediaDevices,'getUserMedia',{
        value:()=>{ throw new Error('Camera must not start without consent') },
      })
    })
    await page.goto('/?measure')
    await expect(page.locator('main')).toHaveAttribute('data-state','ready')
    await page.evaluate(p=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),progressFromPosition(1.77))
    const dialog=page.getByRole('dialog',{name:'The reflection'})
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button',{name:'Continue without camera'}).click()
    await expect(dialog).toBeHidden()
    await page.evaluate(p=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),progressFromPosition(1.2))
    await expect(dialog).toBeHidden()
  })
  test('a captured frame stops the camera immediately', async ({page}) => {
    await page.addInitScript(()=>{
      Object.defineProperty(navigator.mediaDevices,'getUserMedia',{
        value:async ()=>{
          document.body.dataset.cameraCalls='1'
          const canvas=document.createElement('canvas')
          canvas.width=canvas.height=256
          const ctx=canvas.getContext('2d')!
          const draw=()=>{ctx.fillStyle='#c89070';ctx.fillRect(0,0,256,256)}
          draw()
          const media=canvas.captureStream(15)
          const timer=window.setInterval(draw,60)
          const track=media.getVideoTracks()[0]!
          const stop=track.stop.bind(track)
          track.stop=()=>{window.clearInterval(timer);stop();document.body.dataset.cameraStopped='true'}
          return media
        },
      })
    })
    await page.goto('/?measure')
    await expect(page.locator('main')).toHaveAttribute('data-state','ready')
    await page.evaluate(p=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),progressFromPosition(1.77))
    const dialog=page.getByRole('dialog',{name:'The reflection'})
    await expect(dialog).toBeVisible()
    await expect(page.locator('body')).not.toHaveAttribute('data-camera-calls','1')
    await dialog.getByRole('button',{name:'Enable camera'}).click()
    await dialog.getByRole('button',{name:'Capture reflection'}).click()
    await expect(dialog).toBeHidden()
    await expect(page.locator('body')).toHaveAttribute('data-camera-stopped','true')
  })
})
