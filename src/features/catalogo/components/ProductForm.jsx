import { useEffect, useState } from 'react'
import styles from './ProductForm.module.css'

const ESTADO_INICIAL = {
  nombre: '',
  idMarca: '',
  idCategoria: '',
  presentacionGramos: '',
  imagen: '',
  descripcion: '',
}

const normalizar = (texto = '') =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

/**
- Formulario desplegable y controlado para el alta y edición de productos Nutresa
- con validación de tipos HTML5 e integridad referencial de llaves foráneas.
 */
function ProductForm({
  marcas = [],
  categorias = [],
  onCrearProducto,
  productoAEditar = null,
  onActualizarProducto,
  onCancelarEdicion,
  accionSecundaria = null,
}) {
  const [abierto, setAbierto] = useState(false)
  const [formData, setFormData] = useState(ESTADO_INICIAL)
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [mensajeEstado, setMensajeEstado] = useState(null)

  const esModoEdicion = Boolean(productoAEditar)

  useEffect(() => {
    if (!productoAEditar) return

    const marcaEncontrada = (marcas || []).find(
      (m) =>
        Number(m.idMarca ?? m.id) === Number(productoAEditar.idMarca) ||
        normalizar(m.nombreMarca ?? m.nombre) === normalizar(productoAEditar.marca),
    )

    const categoriaEncontrada = (categorias || []).find(
      (c) =>
        Number(c.idCategoria ?? c.id) === Number(productoAEditar.idCategoria) ||
        normalizar(c.nombreCategoria ?? c.nombre) === normalizar(productoAEditar.categoria),
    )

    setFormData({
      nombre: productoAEditar.nombre || '',
      idMarca: marcaEncontrada ? String(marcaEncontrada.idMarca ?? marcaEncontrada.id) : '',
      idCategoria: categoriaEncontrada
        ? String(categoriaEncontrada.idCategoria ?? categoriaEncontrada.id)
        : '',
      presentacionGramos: productoAEditar.presentacionGramos
        ? String(productoAEditar.presentacionGramos)
        : '500',
      imagen:
        typeof productoAEditar.imagen === 'string' &&
        productoAEditar.imagen.startsWith('http')
          ? productoAEditar.imagen
          : '',
      descripcion: productoAEditar.descripcion || '',
    })
    setErrores({})
    setMensajeEstado(null)
    setAbierto(true)
  }, [productoAEditar, marcas, categorias])

  const handleAbrir = () => {
    setFormData(ESTADO_INICIAL)
    setErrores({})
    setMensajeEstado(null)
    setAbierto(true)
  }

  const handleCerrar = () => {
    setAbierto(false)
    setFormData(ESTADO_INICIAL)
    setErrores({})
    setMensajeEstado(null)
    if (onCancelarEdicion) {
      onCancelarEdicion()
    }
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errores[name]) {
      setErrores((prev) => ({ ...prev, [name]: '' }))
    }
    if (mensajeEstado) {
      setMensajeEstado(null)
    }
  }

  const validarFormulario = () => {
    const nuevosErrores = {}
    const nombreLimpio = formData.nombre.trim()
    const descripcionLimpia = formData.descripcion.trim()
    const gramos = Number(formData.presentacionGramos)

    if (!nombreLimpio || nombreLimpio.length < 3 || nombreLimpio.length > 80) {
      nuevosErrores.nombre = 'El nombre debe tener entre 3 y 80 caracteres.'
    }

    const marcaValida = (marcas || []).find(
      (m) => Number(m.idMarca ?? m.id) === Number(formData.idMarca),
    )
    if (!formData.idMarca || !marcaValida) {
      nuevosErrores.idMarca = 'Selecciona una marca válida del catálogo oficial.'
    }

    const categoriaValida = (categorias || []).find(
      (c) => Number(c.idCategoria ?? c.id) === Number(formData.idCategoria),
    )
    if (!formData.idCategoria || !categoriaValida) {
      nuevosErrores.idCategoria = 'Selecciona una categoría válida del catálogo oficial.'
    }

    if (!formData.presentacionGramos || Number.isNaN(gramos) || gramos < 1 || gramos > 10000) {
      nuevosErrores.presentacionGramos = 'El peso neto debe estar entre 1 g y 10000 g.'
    }

    if (!descripcionLimpia || descripcionLimpia.length < 10 || descripcionLimpia.length > 300) {
      nuevosErrores.descripcion = 'La descripción debe tener entre 10 y 300 caracteres.'
    }

    setErrores(nuevosErrores)
    return {
      esValido: Object.keys(nuevosErrores).length === 0,
      marcaValida,
      categoriaValida,
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const { esValido, marcaValida, categoriaValida } = validarFormulario()

    if (!esValido) {
      setMensajeEstado({
        tipo: 'error',
        texto: 'Revisa los campos marcados antes de guardar el producto.',
      })
      return
    }

    const payload = {
      nombre: formData.nombre.trim(),
      idMarca: Number(marcaValida.idMarca ?? marcaValida.id),
      marca: marcaValida.nombreMarca ?? marcaValida.nombre ?? '',
      idCategoria: Number(categoriaValida.idCategoria ?? categoriaValida.id),
      categoria: categoriaValida.nombreCategoria ?? categoriaValida.nombre ?? '',
      presentacionGramos: Number(formData.presentacionGramos),
      imagen: formData.imagen.trim(),
      descripcion: formData.descripcion.trim(),
      disponible: productoAEditar?.disponible ?? true,
    }

    try {
      setEnviando(true)
      setMensajeEstado(null)

      if (esModoEdicion && onActualizarProducto) {
        await onActualizarProducto(productoAEditar.id, payload)
      } else if (onCrearProducto) {
        await onCrearProducto(payload)
      }

      handleCerrar()
    } catch (err) {
      setMensajeEstado({
        tipo: 'error',
        texto: err?.message || 'No fue posible guardar los cambios del producto.',
      })
    } finally {
      setEnviando(false)
    }
  }

  if (!abierto) {
    return (
      <div className={styles.toggleBar}>
        <button type="button" className={styles.openBtn} onClick={handleAbrir}>
          + Agregar producto nuevo
        </button>
        {accionSecundaria}
      </div>
    )
  }

  return (
    <section className={styles.formCard} aria-labelledby="nuevo-producto-titulo">
      <header className={styles.formHeader}>
        <div>
          <h2 id="nuevo-producto-titulo" className={styles.formTitle}>
            {esModoEdicion ? `Editar producto: ${productoAEditar.nombre}` : 'Registrar nuevo producto'}
          </h2>
          <p className={styles.formSubtitle}>
            {esModoEdicion
              ? 'Actualiza la información y las relaciones oficiales del producto.'
              : 'Asocia el producto a una marca y categoría oficial del portafolio Nutresa.'}
          </p>
        </div>

        <button
          type="button"
          className={styles.closeIconBtn}
          onClick={handleCerrar}
          aria-label="Cerrar formulario de producto"
        >
          ✕ Cerrar
        </button>
      </header>

      {mensajeEstado ? (
        <p
          role={mensajeEstado.tipo === 'error' ? 'alert' : 'status'}
          className={`${styles.feedbackBanner} ${
            mensajeEstado.tipo === 'error' ? styles.feedbackError : styles.feedbackSuccess
          }`}
        >
          {mensajeEstado.texto}
        </p>
      ) : null}

      <form className={styles.formGrid} onSubmit={handleSubmit} noValidate>
        <div className={styles.fieldGroup}>
          <label htmlFor="prod-nombre" className={styles.label}>
            Nombre del producto <span className={styles.requiredMark}>*</span>
          </label>
          <input
            id="prod-nombre"
            name="nombre"
            type="text"
            required
            minLength={3}
            maxLength={80}
            value={formData.nombre}
            onChange={handleChange}
            placeholder="Ej. Café Sello Rojo Descafeinado 250g"
            className={styles.input}
          />
          {errores.nombre ? <span className={styles.fieldError}>{errores.nombre}</span> : null}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="prod-marca" className={styles.label}>
            Marca asociada <span className={styles.requiredMark}>*</span>
          </label>
          <select
            id="prod-marca"
            name="idMarca"
            required
            value={formData.idMarca}
            onChange={handleChange}
            className={styles.select}
          >
            <option value="">Selecciona una marca...</option>
            {(marcas || []).map((marca) => {
              const idVal = marca.idMarca ?? marca.id
              const label = marca.nombreMarca ?? marca.nombre
              return (
                <option key={idVal} value={idVal}>
                  {label}
                </option>
              )
            })}
          </select>
          {errores.idMarca ? <span className={styles.fieldError}>{errores.idMarca}</span> : null}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="prod-categoria" className={styles.label}>
            Categoría <span className={styles.requiredMark}>*</span>
          </label>
          <select
            id="prod-categoria"
            name="idCategoria"
            required
            value={formData.idCategoria}
            onChange={handleChange}
            className={styles.select}
          >
            <option value="">Selecciona una categoría...</option>
            {(categorias || []).map((cat) => {
              const idVal = cat.idCategoria ?? cat.id
              const label = cat.nombreCategoria ?? cat.nombre
              return (
                <option key={idVal} value={idVal}>
                  {label}
                </option>
              )
            })}
          </select>
          {errores.idCategoria ? (
            <span className={styles.fieldError}>{errores.idCategoria}</span>
          ) : null}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="prod-gramos" className={styles.label}>
            Peso neto (gramos) <span className={styles.requiredMark}>*</span>
          </label>
          <input
            id="prod-gramos"
            name="presentacionGramos"
            type="number"
            required
            min={1}
            max={10000}
            step={1}
            value={formData.presentacionGramos}
            onChange={handleChange}
            placeholder="Ej. 500"
            className={styles.input}
          />
          {errores.presentacionGramos ? (
            <span className={styles.fieldError}>{errores.presentacionGramos}</span>
          ) : null}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="prod-imagen" className={styles.label}>
            URL de imagen (opcional)
          </label>
          <input
            id="prod-imagen"
            name="imagen"
            type="url"
            maxLength={300}
            value={formData.imagen}
            onChange={handleChange}
            placeholder="https://..."
            className={styles.input}
          />
        </div>

        <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
          <label htmlFor="prod-descripcion" className={styles.label}>
            Descripción completa <span className={styles.requiredMark}>*</span>
          </label>
          <textarea
            id="prod-descripcion"
            name="descripcion"
            required
            minLength={10}
            maxLength={300}
            value={formData.descripcion}
            onChange={handleChange}
            placeholder="Describe características, presentación y usos culinarios..."
            className={styles.textarea}
          />
          {errores.descripcion ? (
            <span className={styles.fieldError}>{errores.descripcion}</span>
          ) : null}
        </div>

        <div className={`${styles.actionsRow} ${styles.fullWidth}`}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={handleCerrar}
            disabled={enviando}
          >
            Cancelar
          </button>
          <button type="submit" className={styles.submitBtn} disabled={enviando}>
            {enviando
              ? 'Guardando...'
              : esModoEdicion
                ? 'Guardar cambios'
                : '+ Guardar producto'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default ProductForm