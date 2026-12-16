# F1 Race Tracker en el portafolio

La página `/f1/` reproduce el Gran Premio de Abu Dhabi de 2026 (sesión 11436 de [OpenF1](https://openf1.org/)). Vite incluye el HTML, el código de la repetición y los estilos de `frontend/f1/`. Los datos de los cuatro pilotos viajan en `frontend/public/f1/carrera.json`. Los visitantes pueden reproducir la carrera y consultar las métricas sin conectarse al servicio local.

## Actualizar la repetición

Desde la raíz del monorepo, con la API de F1 Race Tracker activa y Python con `psycopg` 3 instalado, ejecuta el siguiente comando. PostgreSQL usa la configuración de conexión de libpq del entorno.

```powershell
python tools/export_f1.py --api http://127.0.0.1:8001 --session 11436
```

La exportación consulta la API de FastAPI y calcula en PostgreSQL el número de vueltas válidas, su promedio y la vuelta más rápida por piloto. Excluye tiempos nulos o no positivos y las vueltas con parada en boxes. La consulta es de solo lectura. El archivo JSON se actualiza después de validar la sesión y los datos de los cuatro pilotos.

Para usar otra carrera, revisa los dorsales de `DRIVERS` y el piloto de referencia para el trazado en `tools/export_f1.py`. La sesión publicada cambia al volver a compilar y desplegar el frontend.

## Portada

La imagen `frontend/src/assets/portfolio/f1.webp` se generó con ImageGen y se optimizó para la galería. Se usó el siguiente texto.

> Use case: product-mockup. One square photographic portfolio cover, edge to edge. A single miniature modern Formula One race car in extremely glossy Ferrari red with black carbon-fibre wings and four black slick tires, fully visible. No logos, sponsor graphics, text, numbers or decals. Dynamic, precise overhead high 3/4 view looking down onto the driver's halo, rear wing and nose, car positioned on a beautiful diagonal with its nose pointing toward bottom left and rear wing upper right. The car floats a few centimeters above a seamless solid pale powder blue studio backdrop. Soft diffused realistic shadow directly beneath it, subtle floor. Premium photoreal studio product photography with clean lighting from upper left and gentle reflections. Centered on both axes, filling about 78% of the square's width and height with breathing room on every edge. Minimalist and graphic. Nothing else, no scene, no people, no text, no UI or border.
