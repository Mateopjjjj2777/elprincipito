# ✦ El Principito: Un viaje entre estrellas

Videojuego 2D de plataformas de 8 bits inspirado en *El Principito*, de Antoine de Saint-Exupéry.
Diez mundos, diez jefes, música chiptune original y controles táctiles diseñados primero para móvil.

Sin servidores, sin bases de datos, sin recursos externos: todo el arte, la música y los efectos se generan dentro del propio juego.

## Cómo jugar

| Acción | Táctil | Teclado |
| --- | --- | --- |
| Mover | ◀ / ▶ (mantener) | `A` / `D` o `←` / `→` |
| Saltar | ⬆ (mantener para saltar más alto) | `Espacio` / `W` / `↑` |
| Lanzar estrella mágica | ✦ | `X` / `J` |
| Pausar | Botón `❚❚` | `P` / `Esc` |

Se pueden mantener pulsados varios botones a la vez (por ejemplo, avanzar, saltar y atacar).
Pisa a los enemigos o lánzales estrellas mágicas. Recoge estrellas, enciende los faroles de control y derrota a la criatura al final de cada nivel para abrir el portal.

## Desarrollo local

```bash
npm install
npm run dev        # servidor de desarrollo
npm test           # pruebas automatizadas del motor, niveles, jefes, físicas y guardado
npm run build      # genera la versión de producción en dist/
npm run preview    # previsualiza el build de producción
```

## Publicación en GitHub Pages

El proyecto ya está configurado para publicarse como sitio estático (`base: './'` en `vite.config.js`, rutas relativas y sin backend).

**Opción 1 — GitHub Actions (recomendada):**
1. Crea un repositorio en GitHub y sube este proyecto (`git init`, `git add .`, `git commit`, `git remote add origin …`, `git push`).
2. En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions**.
3. El flujo `.github/workflows/deploy.yml` compila y publica `dist/` automáticamente en cada push a `main`.

**Opción 2 — Despliegue manual:**
```bash
npm run build
```
Sube el contenido de la carpeta `dist/` a la rama `gh-pages` (o configura **Settings → Pages → Deploy from a branch**, rama `gh-pages`, carpeta `/ (root)`).

La URL resultante será `https://<tu-usuario>.github.io/<nombre-del-repositorio>/`.

## Arquitectura

```
src/
  main.js              Arranque, bucle, escalado pixel-perfect y escenas de menú/final
  core/                Configuración, físicas AABB, cámara, partículas, entrada multi-puntero, guardado
  art/                 Generación procedural de pixel art: paletas, Personaje, jefes, fondos y tiles
  audio/               Sintetizador chiptune (Web Audio), 13 composiciones y efectos de sonido
  game/                Jugador, enemigos, proyectiles, 10 niveles declarativos, 10 jefes, mundo
  ui/                  HUD, menús, pantallas de victoria/final y controles táctiles
tests/game.test.js     Pruebas automatizadas
```

El progreso (niveles desbloqueados, estrellas, puntuación y ajustes de audio/controles) se guarda localmente con `localStorage`.

---

*«Lo esencial es invisible a los ojos.»*
