<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

## Deploy / verificación visual en vivo

Tras cualquier cambio que afecte lo que se sirve (UI, rutas, datos), el deploy
NO está hecho hasta completar este ciclo como una unidad atómica:

1. **`pnpm build`** — debe terminar sin error.
2. **Matar el proceso** que ocupa el puerto del túnel (3001):
   ```
   lsof -t -i :3001 | xargs -r kill
   ```
3. **Relanzar el server** — usando `scripts/redeploy.sh` o manualmente:
   ```
   PORT=3001 HOSTNAME="0.0.0.0" NEXT_PUBLIC_API_URL="http://localhost:3001" \
   DATABASE_URL="/Users/esteban/code/news-app/dev.db" \
   node .next/standalone/server.js
   ```
   Confirmar que escucha en `0.0.0.0:3001` con `lsof -i :3001`.
4. **Verificar en LOCAL antes que en el túnel** — los componentes server-side
   SON verificables con curl. Los componentes `"use client"` solo aparecen tras
   hidratación JS en el navegador (no se ven con curl):
   ```
   curl -s http://127.0.0.1:3001/ | grep -c "Newsreader\|line-clamp-2\|860px\|SiteHeader"
   curl -s http://127.0.0.1:3001/api/search?page=1 | head -c 200
   ```
5. **Verificar que el CSS carga desde el cliente** (no basta que exista en disco):
   ```
   CSS_URL=$(curl -s http://127.0.0.1:PORT/ | grep -o '/_next/static/[^"]*\.css')
   curl -s -o /dev/null -w "HTTP %{http_code}, %{size_download}B\n" http://127.0.0.1:PORT/$CSS_URL
   curl -s -o /dev/null -w "HTTP %{http_code}, %{size_download}B\n" https://TUNNEL/$CSS_URL
   ```
   Ambos deben dar **HTTP 200 y tamaño > 10KB**. Si el túnel da 404, el
   navegador recibe HTML sin estilos — el deploy NO está completo.
6. Solo entonces **(re)confirmar el túnel** de Cloudflare.

### Reglas adicionales

- **IMPORTANTE**: `output: "standalone"` requiere copiar `.next/static/` dentro
  de `.next/standalone/.next/static/` después del build. El `server.js` corre
  desde `.next/standalone/` y busca allí. Sin esta copia, todos los assets
  estáticos (CSS, JS, fuentes, imágenes) devuelven 404.

- **Prohibido** anunciar "cambios aplicados" sin que el paso 4 haya sido
  ejecutado y muestre el contenido nuevo.
- Durante desarrollo, preferir UN solo proceso `pnpm dev` persistente con
  hot-reload, con el túnel apuntando a ese puerto fijo. Así los cambios se
  aplican solos sin necesidad de tumbar/levantar el túnel.
- Reservar `pnpm build && pnpm start` solo para la verificación final.
- Mantener el puerto del túnel FIJO entre sesiones; no levantar túneles nuevos
  como forma de "forzar" que se vean cambios (eso enmascara el problema real).
- **Los cambios no commiteados se pierden si se borra `.next/`** sin rebuild.
  Mantener `git status` visible durante el desarrollo.

### Script de redeploy

```
./scripts/redeploy.sh          # build → kill → start → verify
./scripts/redeploy.sh --tunnel # lo mismo + tunnel cloudflared
```

El script ejecuta el ciclo completo y verifica que el servidor responda antes
de anunciar éxito. Es la única forma aprobada de dejar el server actualizado.
