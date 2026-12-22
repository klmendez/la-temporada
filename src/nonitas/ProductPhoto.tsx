import { photoUrl, type Product } from './menu'
import { photoDimensions } from './photoDimensions'
import { sitePath } from '../lib/sitePath'

type Props = {
  product: Product
  sizes: string
  className?: string
  eager?: boolean
  alt?: string
}

/** Fotos subidas desde el panel: `<proyecto>.supabase.co/storage/v1/object/public/<bucket>/carta/<sku>.webp`. */
const storagePhoto = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/[^/]+\/carta\/([^/]+)\.webp$/

export default function ProductPhoto({
  product,
  sizes,
  className,
  eager,
  alt = '',
}: Props) {
  const url = photoUrl(product)
  const dimensions = photoDimensions[product.photo]
  const matchesCatalogPhoto = url === sitePath(`temporada/carta/${product.photo}.webp`)
    || storagePhoto.exec(url)?.[1] === product.photo
  const { width, height, sizes: variants } = dimensions ?? { width: 400, height: 400, sizes: [] }
  const srcSet = dimensions && matchesCatalogPhoto ? [
    ...variants.map(
      (size) => `${url.replace('.webp', `-${size}.webp`)} ${size}w`,
    ),
    `${url} ${width}w`,
  ].join(', ') : undefined
  return (
    <img
      className={className}
      src={url}
      srcSet={srcSet}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      // Las fotos con fondo (no recortadas) se muestran como foto, sin sombra de recorte.
      data-kind={dimensions && matchesCatalogPhoto ? undefined : 'foto'}
      data-video-product={product.photo.startsWith('video-') ? '' : undefined}
      decoding="async"
      loading={eager ? 'eager' : 'lazy'}
    />
  )
}
