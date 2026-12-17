# Solmont Fragancias — Landing page (propuesta)

Landing de una sola página para **Solmont CR**, perfumería en San José, Costa Rica.
Concepto **"Seda dorada en movimiento"**, desarrollado por JC Analytics.

**Vista previa:** https://jcanalyticscr.github.io/solmont-landing/

## Qué incluye

- Estética luxury / VIP: negro obsidiana, dorado champán, bordes finos, textura de grano y paneles de vidrio.
- Logo vectorial (SVG) redibujado del logo original de la marca, legible en el encabezado y en celular.
- Portada animada: SOLMONT en dorado con destello, líneas de seda, polvo dorado (canvas) y parallax con el cursor.
- Animaciones en toda la página: pantalla de carga, títulos que aparecen palabra por palabra, revelado de fotos con cortina dorada, parallax al hacer scroll, tarjetas con inclinación 3D, botones magnéticos, cursor dorado y barra de progreso.
- **Favoritos** con filtro *Todos / Para ella / Para él*; cada producto abre WhatsApp con un mensaje ya escrito.
- Historias, sección **Experiencia Solmont / Atención VIP**, **Cómo comprar**, testimonio con sello giratorio y contacto.
- Sello "Elaborado por JC Analytics" en el pie (abre el WhatsApp de JC Analytics).
- Todos los enlaces llevan solo a WhatsApp, correo o Facebook de la marca.
- Encabezado fijo de vidrio con menú para celular, botón flotante de WhatsApp y barra fija en celular.
- Respeta la opción "reducir movimiento" del sistema y funciona sin JavaScript.
- Vista previa al compartir el link por WhatsApp o Facebook (Open Graph).

## Estructura

```
index.html              Página completa
css/styles.css          Estilos luxury y responsive
css/motion.css          Estados iniciales y efectos de animación
js/motion.js            Motor de animaciones (sin librerías)
js/main.js              Filtro de favoritos y año del pie
assets/img/logo/        Logo SVG: horizontal, completo, monograma y versión de un color
assets/img/             Favicons, frasco e imagen para compartir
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
- [ ] Métodos de pago y costo/tiempo de envío.
- [ ] Fotos propias de los productos de Solmont (hoy son fotos de Unsplash).
- [ ] Permiso de Atardecer Deportivo CR para usar su comentario.
- [ ] Quitar `<meta name="robots" content="noindex, nofollow">` de `index.html` para que Google lo indexe.
- [ ] Dominio propio, si el cliente lo quiere (por ejemplo `solmontcr.com`).

## Créditos de imágenes

- Logo, frasco y portada: material de la página de Facebook de Solmont CR.
- Fotos de perfumes: [Unsplash](https://unsplash.com) (licencia de Unsplash, uso comercial permitido). Muestran marcas de terceros; para la versión final se recomiendan fotos propias.
