# HZ ESSENCE

Storefront digital de perfumería en español, pensada para clientes de Venezuela. Funciona directamente en el navegador; no necesita servidor, cuenta ni dependencias.

## Abrir la tienda

Abre `index.html` en un navegador moderno. La marca, el catálogo y el carrito se guardan en el almacenamiento local de ese navegador.

## Catálogo extraído del PDF

La carga inicial contiene **156 perfumes y sets** identificados en el PDF, con nombres y ambos precios legibles. El precio **Mayor en USD** se presenta como oferta y el precio **Detal en Bs** como alternativa; cada uno conserva su importe de la columna correspondiente. No se convierten ni se actualizan con una tasa de cambio. Se incluyeron las descripciones legibles; los textos de disponibilidad del PDF no se importaron como inventario vigente, así que confirma existencias antes de completar un pedido.

El OCR no permitió cargar con confianza los siguientes registros:

- Nombres incompletos o dudosos: `ARMAF SPAGE ACE`, `XERJOFF CORO`, `KHAMRAH ZANQAM`, `KATY PERRY` y `RALPH LOVE`. El texto de los sets `EROS SET` y `212 MEN SET` no permite confirmar su contenido.
- Precio Mayor USD ambiguo por OCR (`$ll.oo` o `$IO.OO`): `360 CORAL FEM`, `360 FEM`, `360 MEN`, `CAN CAN`, `FERRARI BLACK`, `OLYMPEA`, `VERSACE EROS`, `VERSACE EROS ENERGY`, `VERSACE EROS FLAME`, `ACQUA DI GIO`, `CH FEM`, `CHANEL BLEU CHANEL`, `COCO CHANEL`, `HUGO BOSS BOTTLED`, `HUGO BOSS BOTTLED NIGHT`, `ISSEY MIYAKE L'EAU D'ISSEY`, `JPG SCANDAL INTENSE FEM`, `MONTBLANC LEGEND SPIRIT MEN`, `NAUTICA VOYAGE`, `RALPH`, `INVICTUS PARFUM` y `RABANNE MILLION GOLD`.
- Precios incompletos o sin pareja verificable: `GOOD GIRL`, `HAWAS FIRE`, `AMBER OUD` y `SUPREMACY IN HEAVEN`, además de un registro que solo aparece como `14`.

No se inventaron nombres, precios ni tipos de cambio para completar estos casos. Los cosméticos, splash y combos que no son sets de perfumes se excluyeron.

## Identidad e imágenes del catálogo

Se integró el logotipo que compartiste: `assets/brand-logo.png` muestra la identidad completa y `assets/brand-mark.png` se usa como monograma en la tienda. El nombre y la frase siguen siendo editables desde **Administrar**; el lema inicial es “La firma invisible de tu elegancia”.

Los **156 productos** tienen una foto asignada y probada; usan **153 archivos de imagen únicos** en `assets/products/`: 146 fotografías extraídas del PDF y siete fotos individuales de fuentes externas. Tres productos comparten la ruta de imagen de la fragancia individual correspondiente. Los productos cuyo nombre incluye `SET` muestran solo la fragancia individual, nunca una foto de set o kit: `EROS SET` usa Versace Eros, `212 MEN SET` usa 212 Men NYC, `ARMAF CLUB DE NUIT SET X3 30ML` usa Club de Nuit Intense y `KHAMRAH SET X3 35ML` usa Lattafa Khamrah.

Al revisar visualmente el catálogo, se reemplazaron las fotos con muestras o varios artículos por fotos individuales correctas para `9PM REBEL`, `JPG ULTRA MALE` y `BHARARA ROSE`, tomadas de [Afnan](https://afnan.com/products/9-pm-rebel) y [Parfumo (Ultra Mâle y Bharara Rose)](https://www.parfumo.com/Perfumes/Jean_Paul_Gaultier/Ultra_Male) ([Bharara Rose](https://www.parfumo.com/Perfumes/bharara/rose)). Las otras cuatro fotos individuales externas corresponden a [Versace Eros](https://www.parfumo.com/Perfumes/Versace/Eros_Eau_de_Toilette), [Lattafa Her Confession](https://www.lattafa-usa.com/products/her-confession), [Louis Vuitton Ombre Nomade](https://www.parfumo.com/Perfumes/Louis_Vuitton/Ombre_Nomade) y [Armaf Odyssey Wild One](https://armaf.com/products/odyssey-wild-one). La imagen de `ODYSSEY WILD ONE` extraída del PDF corresponde visualmente a `ODYSSEY AOUD`; se descartó y se agregó la foto individual correcta de Wild One desde Armaf. Se probaron las 156 fotos en el catálogo, sin rutas ni imágenes rotas.

## Cargar y administrar el catálogo

En **Administrar**, puedes cambiar el nombre de la tienda, crear y editar fragancias, actualizar sus precios por separado y eliminar productos. También puedes importar un archivo JSON con una propiedad `products` que contenga una lista de objetos. Cada producto acepta estos campos:

```json
{
  "products": []
}
```

Los campos son `name`, `description`, `category`, `size`, `image`, `usdPrice` y `vesPrice`; `name`, `usdPrice` y `vesPrice` son obligatorios. `image` es opcional y puede contener una ruta de imagen. `usdPrice` corresponde al precio Mayor en USD y `vesPrice` al precio Detal en Bs. También se aceptan nombres de campos en español en archivos importados. Los precios deben ser positivos y se introducen de forma independiente; la tienda no calcula una tasa ni convierte importes. También se pueden importar y exportar archivos CSV. Exporta una copia JSON antes de editar el catálogo si quieres conservar un respaldo.

## Preparación para pedidos

El carrito prepara un resumen de pedido en la moneda que elija el cliente. Al confirmarlo, la página emite el evento `hz-essence:order-created` con el resumen estructurado del pedido. Una integración futura puede escuchar ese evento; esta versión no conecta ni simula un bot, pagos, tasa de cambio o servicio externo.

## Inspiración de UX

Se revisaron repositorios públicos de tiendas de perfumes: [ecommerce-perfumes](https://github.com/yassinds22/ecommerce-perfumes), [nextjs-perfume-store](https://github.com/nadidazwad/nextjs-perfume-store) y [perfume-ecommerce-store-dashboard](https://github.com/abdouh071/perfume-ecommerce-store-dashboard). A nivel de producto, sirvieron como referencia el catálogo con búsqueda/descubrimiento, una administración independiente de la tienda y una experiencia localizada. Esta implementación es original y no reutiliza su código ni sus recursos.
