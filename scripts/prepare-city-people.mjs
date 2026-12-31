import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const source = process.argv[2]
if (!source) throw new Error('Provide the street reference.')
const out = process.env.CITY_OUTPUT || 'public/images/city'
await mkdir(out, { recursive: true })
// Silhouettes traced from the supplied street illustration.
const figures = [
  {
    box: [423, 365, 112, 292],
    path: 'M 459 406 Q 459 382 477 370 Q 488 365 499 385 L 506 403 Q 518 413 522 440 L 531 514 L 523 531 L 513 529 L 510 560 L 504 617 L 510 632 L 504 642 L 490 643 L 482 635 L 480 587 L 473 556 L 467 597 L 460 633 L 449 649 L 436 650 L 435 641 L 444 621 L 447 572 L 443 539 L 430 536 L 426 524 L 429 470 L 436 431 L 447 414 Z',
  },
  {
    box: [576, 375, 74, 199],
    path: 'M 598 399 Q 594 391 600 382 Q 607 377 617 380 Q 625 384 624 395 L 622 402 L 632 406 Q 641 411 643 429 L 647 477 L 640 489 L 633 485 L 630 516 L 625 558 L 629 568 L 619 571 L 611 567 L 608 532 L 604 512 L 600 539 L 596 561 L 600 567 L 590 569 L 584 564 L 588 529 L 589 489 L 582 484 L 580 466 L 581 425 L 586 410 Z',
  },
  {
    box: [687, 378, 75, 202],
    path: 'M 711 401 Q 710 387 718 382 Q 729 378 735 388 L 738 401 L 746 405 Q 754 415 755 429 L 758 472 L 753 486 L 748 484 L 746 518 L 738 555 L 743 568 L 739 574 L 729 574 L 722 565 L 719 524 L 714 515 L 713 541 L 710 566 L 714 573 L 704 576 L 699 570 L 702 537 L 699 496 L 696 483 L 690 480 L 689 467 L 692 425 L 699 411 Z',
  },
]
for (let i = 0; i < figures.length; i++) {
  const {
    box: [left, top, width, height],
    path,
  } = figures[i]
  const mask = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="' +
      [left, top, width, height].join(' ') +
      '"><path fill="white" d="' +
      path +
      '"/></svg>',
  )
  const alpha = await sharp(mask).blur(0.65).png().toBuffer()
  await sharp(source)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .composite([{ input: alpha, blend: 'dest-in' }])
    .webp({ quality: 94, alphaQuality: 100 })
    .toFile(out + '/person-' + i + '.webp')
}
