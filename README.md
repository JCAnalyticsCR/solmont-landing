# Solmont Fragancias — Landing page (propuesta)

Landing de una sola página para **Solmont CR**, perfumería en San José, Costa Rica.
Concepto **"Seda dorada en movimiento"**, desarrollado por JC Analytics.

**Vista previa:** https://jcanalyticscr.github.io/solmont-landing/

## Qué incluye

- Portada animada: el nombre con un brillo dorado que lo recorre, líneas de seda que se dibujan y ondulan, chispas doradas y parallax con el cursor (solo en escritorio).
- Garantías de la marca y una marquesina con los nombres de los perfumes.
- **Favoritos** con filtro *Todos / Para ella / Para él*. Cada producto abre WhatsApp con un mensaje ya escrito.
- Historias (fresco, floral, nicho), **Cómo comprar** en 3 pasos, testimonio con un sello giratorio, **preguntas frecuentes** y contacto.
- Botón flotante de WhatsApp en escritorio y barra fija en celular.
- Responsive: escritorio, tablet y celular. Respeta la opción "reducir movimiento" del sistema.
- Vista previa al compartir el link por WhatsApp o Facebook (Open Graph).

## Estructura

```
index.html          Página completa
css/styles.css      Estilos, animaciones y responsive
js/main.js          Filtro, parallax, revelado al hacer scroll
assets/img/         Logo, frasco, favicon e imagen para compartir
```

No usa frameworks ni pasos de compilación: es HTML, CSS y JavaScript estático.

## Verla en tu computadora

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Publicación (GitHub Pages)

Settings → Pages → *Build and deployment* → Source: **Deploy from a branch** → Branch: `main` / `(root)` → Save.
El sitio queda en `https://jcanalyticscr.github.io/solmont-landing/` en uno o dos minutos.

## Pendiente antes de salir oficialmente

- [ ] Precios en ₡ de cada perfume (hoy dicen `₡[PRECIO]`).
- [ ] Horario de atención, métodos de pago y costo/tiempo de envío.
- [ ] Fotos propias de los productos de Solmont (hoy son fotos de Unsplash).
- [ ] Permiso de Atardecer Deportivo CR para usar su comentario.
- [ ] Quitar `<meta name="robots" content="noindex, nofollow">` de `index.html` para que Google lo indexe.
- [ ] Dominio propio, si el cliente lo quiere (por ejemplo `solmontcr.com`).

## Créditos de imágenes

- Logo, frasco y portada: material de la página de Facebook de Solmont CR.
- Fotos de perfumes: [Unsplash](https://unsplash.com) (licencia de Unsplash, uso comercial permitido). Muestran marcas de terceros; para la versión final se recomiendan fotos propias.
