# valentine-heart

a math-based valentine's card. slide k from 0 to 74.73 and watch the heart curve form.

```
y = x^(2/3) + 0.9 * sin(kx) * sqrt(3 - x²)
```

## setup

```bash
npm install
npm run dev
```

## assets

drop these in `public/`:

- `music.mp3` — background music
- `valentine.gif` — shown on completion
- `yay.gif` — shown after yes

## deploy

```bash
vercel
```

## stack

vite + react
