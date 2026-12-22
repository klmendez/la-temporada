import { supabase } from '../lib/supabase'
import type { Barrio } from '../data/barrios'
import { products, type Product } from './menu'
import { deliveryZones } from './delivery'

type CatalogRow = Omit<Product, 'photo' | 'imageUrl'> & {
  sku: string
  image_url: string | null
}

export const localStore = { products, zones: deliveryZones, canSaveOrders: false }

export async function loadStore() {
  if (!supabase) throw new Error('Falta la conexión con Supabase')
  const [catalog, zones] = await Promise.all([
    supabase.rpc('nonitas_catalog'),
    supabase.from('delivery_zones').select('id, name, price').eq('active', true).order('name'),
  ])
  // El proyecto puede tener clave pública antes de que se instale el esquema.
  if (catalog.error?.code === 'PGRST202' && zones.error?.code === 'PGRST205') return localStore
  if (catalog.error || zones.error) throw catalog.error ?? zones.error
  return {
    products: (catalog.data as CatalogRow[]).map(({ sku, image_url, ...row }) => ({
      ...row,
      photo: sku,
      imageUrl: image_url,
    })),
    zones: zones.data as Barrio[],
    canSaveOrders: true,
  }
}
