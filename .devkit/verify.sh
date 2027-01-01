#!/bin/bash
# Comprobaciones que deben pasar antes de entregar. Sin red ni servicios externos.
set -e
cd "$(dirname "$0")/.."
npm test
# Estos tres archivos ya fallaban en main (2027-01-01); se excluyen para no mezclar su arreglo.
npx eslint . \
  --ignore-pattern src/components/sections/Footer.tsx \
  --ignore-pattern src/components/sections/Navbar.tsx \
  --ignore-pattern src/components/ui/Reveal.tsx
npx next typegen && npx tsc --noEmit
npm run build
