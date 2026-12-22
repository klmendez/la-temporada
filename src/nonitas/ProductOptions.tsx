import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ShoppingBag } from 'lucide-react'
import { MAX_QUANTITY, type Item, type ItemDetails } from './cart'
import { priceLabel, type Product } from './menu'
import {
  cleanChoices,
  extraPrice,
  groupsFor,
  isCustomizable,
  unitPrice,
  validChoices,
  type Group,
} from './options'
import ProductPhoto from './ProductPhoto'
import Quantity from './Quantity'

type Props = {
  product: Product
  item?: Item
  /** Subtotal del pedido ya formateado. */
  subtotal?: string
  onClose: () => void
  onSave: (units: ItemDetails[]) => void
  fromOrder?: boolean
}
export default function ProductOptions({
  product,
  item,
  subtotal,
  onClose,
  onSave,
  fromOrder,
}: Props) {
  const { name, photo } = product
  const dialog = useRef<HTMLDialogElement>(null)
  const confirmation = useRef<HTMLHeadingElement>(null)
  const customizable = isCustomizable(photo)
  const [units, setUnits] = useState<ItemDetails[]>(() => [
    {
      choices: cleanChoices(photo, item?.choices),
      qty: customizable ? 1 : (item?.qty ?? 1),
      note: item?.note ?? '',
    },
  ])
  const [activeUnit, setActiveUnit] = useState(0)
  const [added, setAdded] = useState(false)
  const unitHeader = useRef<HTMLHeadingElement>(null)
  const { choices, note } = units[activeUnit]
  const qty = customizable ? units.length : units[0].qty
  const groups = groupsFor(photo, choices)
  const complete = validChoices(groups, choices)
  const incompleteIndex = units.findIndex(
    (unit) => !validChoices(groupsFor(photo, unit.choices), unit.choices),
  )
  const total = units.reduce(
    (sum, unit) => sum + unitPrice(product, unit.choices) * unit.qty,
    0,
  )

  function updateUnit(change: (unit: ItemDetails) => ItemDetails) {
    setUnits((current) =>
      current.map((unit, index) =>
        index === activeUnit ? change(unit) : unit,
      ),
    )
  }

  function resizeUnits(delta: number) {
    const next = Math.max(1, Math.min(MAX_QUANTITY, qty + delta))
    if (!customizable) {
      updateUnit((unit) => ({ ...unit, qty: next }))
      return
    }
    if (next === qty) return
    if (next < qty) {
      setActiveUnit((index) => Math.min(index, next - 1))
      setUnits((current) => current.slice(0, next))
    } else {
      setUnits((current) => [...current, { choices: {}, qty: 1, note: '' }])
    }
  }

  function selectUnit(index: number) {
    setActiveUnit(index)
    unitHeader.current?.scrollIntoView({ block: 'start' })
    unitHeader.current?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    const element = dialog.current!
    const old = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    element.showModal()
    return () => {
      element.close()
      document.documentElement.style.overflow = old
    }
  }, [])
  useLayoutEffect(() => {
    if (added) confirmation.current?.focus({ preventScroll: true })
  }, [added])

  function toggle(group: Group, option: string) {
    updateUnit((unit) => {
      const current = unit.choices
      const existing = current[group.id] ?? []
      const next =
        group.count === 1
          ? [option]
          : existing.includes(option)
            ? existing.filter((value) => value !== option)
            : [...existing, option].slice(0, group.count)
      return { ...unit, choices: { ...current, [group.id]: next } }
    })
  }

  return (
    <dialog
      ref={dialog}
      className="detail"
      aria-labelledby="options-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {added ? (
        <div className="added-panel">
          <div className="added-check">
            <Check size={30} aria-hidden="true" />
          </div>
          <h2 id="options-title" tabIndex={-1} ref={confirmation}>
            Agregado al pedido
          </h2>
          <p>
            {qty} × {name}
          </p>
          {subtotal !== undefined && (
            <p>
              Subtotal del pedido <strong>{subtotal}</strong>
            </p>
          )}
          <div className="added-actions">
            <button className="secondary" onClick={onClose}>
              Seguir explorando
            </button>
            <a className="primary" href="#pedido" onClick={onClose}>
              <ShoppingBag /> Ver mi pedido
            </a>
          </div>
        </div>
      ) : (
        <form
          className="detail-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (!complete) return
            if (incompleteIndex !== -1) {
              selectUnit(incompleteIndex)
              return
            }
            onSave(units.map((unit) => ({ ...unit, note: unit.note.trim() })))
            if (item) onClose()
            else setAdded(true)
          }}
        >
          <div className="detail-toolbar">
            <button className="detail-back" type="button" onClick={onClose}>
              <ArrowLeft size={18} />{' '}
              {item || fromOrder ? 'Volver al pedido' : 'Volver al catálogo'}
            </button>
          </div>
          <div className="detail-scroll">
            <header className="detail-hero">
              <div className="detail-visual">
                <ProductPhoto
                  product={product}
                  sizes="(min-width: 700px) 310px, 76vw"
                  eager
                  alt={name}
                />
              </div>
              <div className="detail-copy">
                <h2 id="options-title">{name}</h2>
                <p>{product.description}</p>
                <p className="base-price">
                  <strong>{priceLabel(product.price)}</strong>{' '}
                  {product.price > 0 && <span>Precio por unidad</span>}
                </p>
              </div>
            </header>
            <div className="options detail-options">
              {customizable && !item && (
                <>
                  <div className="detail-quantity batch-quantity">
                    <span>Unidades</span>
                    <Quantity name={name} value={qty} onChange={resizeUnits} />
                  </div>
                  {qty > 1 && (
                    <div className="unit-navigation">
                      <button
                        type="button"
                        disabled={activeUnit === 0}
                        onClick={() => selectUnit(activeUnit - 1)}
                        aria-label="Unidad anterior"
                      >
                        <ArrowLeft size={18} />
                      </button>
                      <h3 ref={unitHeader} tabIndex={-1}>
                        Unidad {activeUnit + 1} de {qty}
                      </h3>
                      <button
                        type="button"
                        disabled={activeUnit === qty - 1}
                        onClick={() => selectUnit(activeUnit + 1)}
                        aria-label="Unidad siguiente"
                      >
                        <ArrowRight size={18} />
                      </button>
                    </div>
                  )}
                </>
              )}
              {groups.map((group) => {
                const values = choices[group.id] ?? []
                const full = values.length === group.count
                const min = group.min ?? group.count
                return (
                  <fieldset key={group.id}>
                    <legend>
                      {group.label}{' '}
                      <span aria-live="polite">
                        {values.length}/{group.count}
                      </span>
                    </legend>
                    <p className="option-rule">
                      {min === group.count
                        ? `Elige ${group.count} · Obligatorio`
                        : `Hasta ${group.count} · Opcional`}
                      
                    </p>
                    <div className="alternatives">
                      {group.options.map((option) => {
                        const checked = values.includes(option)
                        const cost = extraPrice(group, option)
                        return (
                          <label
                            key={option}
                            className={checked ? 'selected' : ''}
                          >
                            <input
                              type={group.count === 1 ? 'radio' : 'checkbox'}
                              name={group.id}
                              checked={checked}
                              disabled={!checked && group.count > 1 && full}
                              onChange={() => toggle(group, option)}
                            />
                            <span>
                              {option}
                              {group.extraPrices && (
                                <small>
                                  {cost ? `+${priceLabel(cost)}` : 'Incluido'}
                                </small>
                              )}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                )
              })}
              {!customizable && (
                <div className="detail-quantity">
                  <span>Cantidad</span>
                  <Quantity name={name} value={qty} onChange={resizeUnits} />
                </div>
              )}
              <label className="note-label" htmlFor="product-note">
                Observaciones <span>(opcional)</span>
              </label>
              <textarea
                id="product-note"
                rows={2}
                maxLength={300}
                value={note}
                onChange={(event) =>
                  updateUnit((unit) => ({ ...unit, note: event.target.value }))
                }
              />
            </div>
          </div>
          <div className="detail-bottom">
            <div className="detail-total" aria-live="polite">
              <span>
                Total · {qty} {qty === 1 ? 'unidad' : 'unidades'}
              </span>
              <strong>{product.price > 0 ? priceLabel(total) : 'Por confirmar'}</strong>
            </div>
            <button className="primary" type="submit" disabled={!complete}>
              {item
                ? 'Guardar cambios'
                : complete && incompleteIndex !== -1
                  ? `Personalizar unidad ${incompleteIndex + 1}`
                  : 'Agregar al pedido'}
            </button>
            {!complete && <p>Completa las opciones obligatorias.</p>}
          </div>
        </form>
      )}
    </dialog>
  )
}
