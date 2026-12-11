
import { useMemo, useState } from 'react'

import PresentacionesTabla from '@/features/catalogo/components/PresentacionesTabla'

// ===== G1-PRE · Presentaciones · inicio (imports) =====
import PresentacionForm from '@/features/catalogo/components/PresentacionForm'
import PresentacionEditarForm from '@/features/catalogo/components/PresentacionEditarForm'
import { usePresentaciones } from '@/features/catalogo/hooks/usePresentaciones'
// ===== G1-PRE · Presentaciones · fin (imports) =====

import ProductCard from '@/features/catalogo/components/ProductCard'

// ===== G1-PRO · CRUD Producto · inicio (imports) =====
import ProductForm from '@/features/catalogo/components/ProductForm'
import productFormStyles from '@/features/catalogo/components/ProductForm.module.css'
// ===== G1-PRO · CRUD Producto · fin (imports) =====

import { useCatalogo } from '@/features/catalogo/hooks/useCatalogo'

// ===== G1-CAT · Categorías · inicio (imports) =====
import CategoriaList from '@/features/catalogo/components/CategoriaList'
import { useCategorias } from '@/features/catalogo/hooks/useCategorias'
// ===== G1-CAT · Categorías · fin (imports) =====

// ===== G1-MAR · Marca · inicio (imports) =====
import MarcaFiltro from '@/features/catalogo/components/MarcaFiltro'
import { useMarcas } from '@/features/catalogo/hooks/useMarcas'
// ===== G1-MAR · Marca · fin (imports) =====

import styles from './CatalogoPage.module.css'
import { useSearch } from '@/core/context/useSearch'

const PRODUCTOS_POR_PAGINA = 6

const normalizarTexto = (texto = '') =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

const obtenerTextoPresentacion = (item) => {
  if (!item) return ''
  if (typeof item === 'string') return item
  return (
    item.nombrePresentacion ??
    item.nombre ??
    item.presentacion ??
    item.descripcion ??
    item.peso ??
    ''
  )
}

function CatalogoPage() {
  // ===== G1-PRO · CRUD Producto · inicio (estado) =====
  const {
    productos = [],
    isLoading,
    error,
    agregarProducto,
    editarProducto,
    borrarProducto,
  } = useCatalogo()

  const [productoEditando, setProductoEditando] = useState(null)

  const handleSeleccionarParaEditar = (producto) => {
    setProductoEditando(producto)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleEliminarProducto = async (id) => {
    await borrarProducto(id)
    if (productoEditando && String(productoEditando.id) === String(id)) {
      setProductoEditando(null)
    }
  }
  // ===== G1-PRO · CRUD Producto · fin (estado) =====

  const { terminoBusqueda = '', limpiarBusqueda } = useSearch()
  const termino = normalizarTexto(terminoBusqueda)

  // ===== G1-CAT · Categorías · inicio (estado) =====
  const {
    categorias,
    isLoading: isLoadingCategorias,
    isCreating: isCreatingCategoria,
    error: errorCategorias,
    isEmpty: isEmptyCategorias,
    categoriaSeleccionadaId,
    categoriaDetalle,
    isLoadingDetalle: isLoadingDetalleCategoria,
    errorDetalle: errorDetalleCategoria,
    crearCategoria,
    consultarCategoriaPorId,
    limpiarDetalle: limpiarDetalleCategoria,
  } = useCategorias()

  const siguienteIdCategoria =
    (categorias || []).reduce((max, c) => Math.max(max, Number(c.idCategoria) || 0), 0) + 1

  const categoriaActual =
    categoriaDetalle ||
    (categorias || []).find(
      (c) => Number(c.idCategoria) === Number(categoriaSeleccionadaId),
    )
  // ===== G1-CAT · Categorías · fin (estado) =====

  // ===== G1-MAR · Marca · inicio (estado) =====
  const {
    marcas,
    cargandoMarcas,
    errorMarcas,
    crearMarca,
    creandoMarca,
    siguienteIdMarca,
  } = useMarcas()

  const [marcaSeleccionada, setMarcaSeleccionada] = useState(null)

  const marcaActual = (marcas || []).find(
    (m) => Number(m.idMarca) === Number(marcaSeleccionada),
  )

  const productosPorMarca =
    marcaSeleccionada === null
      ? productos || []
      : (productos || []).filter((p) => {
          if (p.idMarca !== undefined && p.idMarca !== null) {
            return Number(p.idMarca) === Number(marcaSeleccionada)
          }
          return (
            normalizarTexto(p.marca) ===
            normalizarTexto(marcaActual?.nombreMarca)
          )
        })
  // ===== G1-MAR · Marca · fin (estado) =====

  // ===== G1-PRE · Presentaciones · inicio (estado) =====
  const {
    presentaciones,
    isLoading: isLoadingPresentaciones,
    error: errorPresentaciones,
    isEmpty: isEmptyPresentaciones,
    registrarPresentacion,
    cargarPresentacionParaEdicion,
    editarPresentacion,
  } = usePresentaciones()

  const [presentacionEditando, setPresentacionEditando] = useState(null)
  const [mostrarFormPresentacion, setMostrarFormPresentacion] = useState(false)
  // ===== G1-PRE · Presentaciones · fin (estado) =====

  // ===== G1-BUS · Buscador, Filtros Combinados y Paginación (HU 5.1 / 5.2 / 5.3) · inicio =====
  const [presentacionSeleccionada, setPresentacionSeleccionada] = useState('')

  const obtenerOpcionesPresentaciones = () => {
    const mapa = new Map()
    const presentacionesBase = Array.isArray(presentaciones) ? presentaciones : []
    const productosBase = Array.isArray(productos) ? productos : []

    presentacionesBase.forEach((item) => {
      const texto = String(obtenerTextoPresentacion(item) || '').trim()
      if (texto) mapa.set(normalizarTexto(texto), texto)
    })

    productosBase.forEach((producto) => {
      const textoSimple = String(
        obtenerTextoPresentacion(producto.presentacion) || '',
      ).trim()
      if (textoSimple) mapa.set(normalizarTexto(textoSimple), textoSimple)

      if (Array.isArray(producto.presentaciones)) {
        producto.presentaciones.forEach((p) => {
          const textoItem = String(obtenerTextoPresentacion(p) || '').trim()
          if (textoItem) mapa.set(normalizarTexto(textoItem), textoItem)
        })
      }
    })

    return Array.from(mapa.values())
  }

  const opcionesPresentaciones = obtenerOpcionesPresentaciones()

  const productosPorCategoria =
    categoriaSeleccionadaId === null
      ? productosPorMarca
      : productosPorMarca.filter((p) => {
          const coincidePorId =
            p.idCategoria !== undefined &&
            p.idCategoria !== null &&
            Number(p.idCategoria) === Number(categoriaSeleccionadaId)

          const nombreCategoriaProducto = normalizarTexto(
            p.categoria ?? p.nombreCategoria ?? '',
          )
          const nombreCategoriaSeleccionada = normalizarTexto(
            categoriaActual?.nombreCategoria ?? '',
          )
          const coincidePorNombre =
            Boolean(nombreCategoriaProducto) &&
            Boolean(nombreCategoriaSeleccionada) &&
            nombreCategoriaProducto === nombreCategoriaSeleccionada

          return coincidePorId || coincidePorNombre
        })

  const productosPorPresentacion = !presentacionSeleccionada
    ? productosPorCategoria
    : productosPorCategoria.filter((producto) => {
        const presNorm = normalizarTexto(presentacionSeleccionada)
        const presSimple = normalizarTexto(
          obtenerTextoPresentacion(producto.presentacion),
        ).includes(presNorm)

        const presEnArray = Array.isArray(producto.presentaciones)
          ? producto.presentaciones.some((item) =>
              normalizarTexto(obtenerTextoPresentacion(item)).includes(presNorm),
            )
          : false

        const presEnNombre = normalizarTexto(producto.nombre).includes(presNorm)

        return presSimple || presEnArray || presEnNombre
      })

  const productosFiltrados = productosPorPresentacion.filter((producto) => {
    if (!termino) return true

    const coincideNombre = normalizarTexto(producto.nombre).includes(termino)
    const coincideMarca = normalizarTexto(producto.marca).includes(termino)
    const coincideCategoria = normalizarTexto(producto.categoria).includes(termino)
    const coincideDescripcion = normalizarTexto(producto.descripcion).includes(termino)

    const estadoTexto = producto.disponible
      ? 'disponible disponibles'
      : 'no disponible agotado agotados'

    const coincideDisponibilidad =
      producto.disponibilidad?.toLowerCase().includes(termino) ||
      estadoTexto.includes(termino)

    return (
      coincideNombre ||
      coincideMarca ||
      coincideCategoria ||
      coincideDescripcion ||
      coincideDisponibilidad
    )
  })

  const claveFiltros = `${termino}|${marcaSeleccionada ?? ''}|${categoriaSeleccionadaId ?? ''}|${presentacionSeleccionada}`

  const [estadoPaginacion, setEstadoPaginacion] = useState({
    clave: claveFiltros,
    pagina: 1,
  })

  const paginaActual =
    estadoPaginacion.clave === claveFiltros ? estadoPaginacion.pagina : 1

  const setPaginaActual = (valorOActualizador) => {
    setEstadoPaginacion((prev) => {
      const paginaBase = prev.clave === claveFiltros ? prev.pagina : 1
      const siguientePagina =
        typeof valorOActualizador === 'function'
          ? valorOActualizador(paginaBase)
          : valorOActualizador

      return { clave: claveFiltros, pagina: siguientePagina }
    })
  }

  const respuestaPaginada = useMemo(() => {
    const totalElements = productosFiltrados.length
    const totalPages = Math.max(1, Math.ceil(totalElements / PRODUCTOS_POR_PAGINA))
    const pageSafe = Math.min(paginaActual, totalPages)
    const inicio = (pageSafe - 1) * PRODUCTOS_POR_PAGINA
    const content = productosFiltrados.slice(inicio, inicio + PRODUCTOS_POR_PAGINA)

    return {
      content,
      page: pageSafe,
      size: PRODUCTOS_POR_PAGINA,
      totalElements,
      totalPages,
    }
  }, [productosFiltrados, paginaActual])

  const hayFiltrosActivos =
    Boolean(termino) ||
    marcaSeleccionada !== null ||
    categoriaSeleccionadaId !== null ||
    Boolean(presentacionSeleccionada)

  const limpiarTodosLosFiltros = () => {
    setMarcaSeleccionada(null)
    if (categoriaSeleccionadaId !== null) {
      limpiarDetalleCategoria?.()
    }
    setPresentacionSeleccionada('')
    limpiarBusqueda?.()
  }

  const sinResultadosDeBusqueda = Boolean(termino) && productosFiltrados.length === 0
  const sinResultadosPorMarca =
    !termino &&
    (marcaSeleccionada !== null ||
      categoriaSeleccionadaId !== null ||
      Boolean(presentacionSeleccionada)) &&
    productosFiltrados.length === 0
  const catalogoVacio = !hayFiltrosActivos && (!productos || productos.length === 0)
  // ===== G1-BUS · Buscador, Filtros Combinados y Paginación · fin =====

  const botonAgregarPresentacion = (
    <button
      type="button"
      onClick={() => setMostrarFormPresentacion((prev) => !prev)}
      className={productFormStyles.openBtn}
      aria-expanded={mostrarFormPresentacion}
    >
      {mostrarFormPresentacion ? '✕ Ocultar formulario' : '+ Agregar presentación'}
    </button>
  )

  return (
    <section className={styles.module} aria-labelledby="catalogo-titulo">
      <header className={styles.header}>
        <h1 id="catalogo-titulo">Catálogo Nutresa</h1>
        <p className={styles.subtitle}>
          Explora el portafolio oficial por marca, categoría y disponibilidad.
        </p>
      </header>

      {/* 1. Botones de Agregar Producto y Agregar Presentación encima de la vitrina */}
      {/* ===== G1-PRO · CRUD Producto · inicio (vista) ===== */}
      <ProductForm
        marcas={marcas}
        categorias={categorias}
        onCrearProducto={agregarProducto}
        productoAEditar={productoEditando}
        onActualizarProducto={editarProducto}
        onCancelarEdicion={() => setProductoEditando(null)}
        accionSecundaria={botonAgregarPresentacion}
      />
      {/* ===== G1-PRO · CRUD Producto · fin (vista) ===== */}

      {mostrarFormPresentacion ? (
        <PresentacionForm onCrearPresentacion={registrarPresentacion} />
      ) : null}

      {/* 2. Filtro por Presentación encima de la vitrina */}
      <form
        className={`catalogo-filtro-panel ${styles.filtroPanel}`}
        aria-label="Filtro por presentación del catálogo"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className={styles.filtroControlesRow}>
          <div className={styles.filtroCampo}>
            <label htmlFor="filtro-presentacion-select" className={styles.filtroLabel}>
              Filtrar por presentación
            </label>
            <select
              id="filtro-presentacion-select"
              className={styles.filtroSelect}
              value={presentacionSeleccionada}
              onChange={(e) => setPresentacionSeleccionada(e.target.value)}
            >
              <option value="">Todas las presentaciones</option>
              {opcionesPresentaciones.map((pres) => (
                <option key={pres} value={pres}>
                  {pres}
                </option>
              ))}
            </select>
          </div>

          {hayFiltrosActivos ? (
            <button
              type="button"
              className={styles.btnLimpiarFiltros}
              onClick={limpiarTodosLosFiltros}
            >
              Limpiar filtros
            </button>
          ) : null}
        </div>
      </form>

      {/* 3. Vitrina de Productos y Paginación */}
      {isLoading ? (
        <article className={styles.statusCard} role="status">
          Cargando productos del catálogo...
        </article>
      ) : null}

      {error ? (
        <article className={`${styles.statusCard} ${styles.statusError}`} role="alert">
          {error}
        </article>
      ) : null}

      {!isLoading && !error && catalogoVacio ? (
        <article className={styles.statusCard}>
          No hay productos disponibles en este momento
        </article>
      ) : null}

      {!isLoading && !error && sinResultadosPorMarca ? (
        <article className={styles.statusCard} role="alert">
          No hay productos para los filtros seleccionados.
        </article>
      ) : null}

      {!isLoading && !error && sinResultadosDeBusqueda ? (
        <article className={styles.statusCard} role="alert">
          No se encontraron productos disponibles para "{terminoBusqueda}".
        </article>
      ) : null}

      {!isLoading && !error && respuestaPaginada.content.length > 0 ? (
        <>
          <div className={styles.vitrinaGrid}>
            {respuestaPaginada.content.map((producto) => (
              <ProductCard
                key={producto.id}
                id={producto.id}
                nombre={producto.nombre}
                marca={producto.marca}
                categoria={producto.categoria}
                imagen={producto.imagen}
                onEditar={() => handleSeleccionarParaEditar(producto)}
                onEliminar={handleEliminarProducto}
              />
            ))}
          </div>

          {respuestaPaginada.totalPages > 1 ? (
            <nav className={styles.paginacionNav} aria-label="Paginación del catálogo">
              <button
                type="button"
                className={styles.paginacionBtn}
                disabled={respuestaPaginada.page <= 1}
                onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>

              <div className={styles.paginacionNumeros}>
                {Array.from(
                  { length: respuestaPaginada.totalPages },
                  (_, index) => index + 1,
                ).map((numeroPagina) => (
                  <button
                    key={numeroPagina}
                    type="button"
                    aria-current={
                      numeroPagina === respuestaPaginada.page ? 'page' : undefined
                    }
                    className={`${styles.paginacionBtn} ${
                      numeroPagina === respuestaPaginada.page
                        ? styles.paginacionBtnActivo
                        : ''
                    }`}
                    onClick={() => setPaginaActual(numeroPagina)}
                  >
                    {numeroPagina}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className={styles.paginacionBtn}
                disabled={respuestaPaginada.page >= respuestaPaginada.totalPages}
                onClick={() =>
                  setPaginaActual((p) =>
                    Math.min(respuestaPaginada.totalPages, p + 1),
                  )
                }
              >
                Siguiente
              </button>
            </nav>
          ) : null}
        </>
      ) : null}

      {/* 4. Filtros de Marca y Categoría */}
      <div className={styles.filtrosSuperioresGrid}>
        {/* ===== G1-MAR · Marca · inicio (vista) ===== */}
        <MarcaFiltro
          marcas={marcas}
          marcaSeleccionada={marcaSeleccionada}
          onSeleccionarMarca={setMarcaSeleccionada}
          cargando={cargandoMarcas}
          error={errorMarcas}
          onCrearMarca={crearMarca}
          siguienteId={siguienteIdMarca}
          creando={creandoMarca}
        />
        {/* ===== G1-MAR · Marca · fin (vista) ===== */}

        {/* ===== G1-CAT · Categorías · inicio (vista) ===== */}
        <CategoriaList
          categorias={categorias}
          isLoading={isLoadingCategorias}
          error={errorCategorias}
          isEmpty={isEmptyCategorias}
          onCrearCategoria={crearCategoria}
          siguienteId={siguienteIdCategoria}
          isCreating={isCreatingCategoria}
          categoriaSeleccionadaId={categoriaSeleccionadaId}
          categoriaDetalle={categoriaDetalle}
          isLoadingDetalle={isLoadingDetalleCategoria}
          errorDetalle={errorDetalleCategoria}
          onSeleccionarCategoria={consultarCategoriaPorId}
          onCerrarDetalle={limpiarDetalleCategoria}
        />
        {/* ===== G1-CAT · Categorías · fin (vista) ===== */}
      </div>

      {/* 5. Tabla y edición de Presentaciones */}
      {/* ===== G1-PRE · Presentaciones · inicio (vista) ===== */}
      <PresentacionesTabla
        presentaciones={presentaciones}
        isLoading={isLoadingPresentaciones}
        error={errorPresentaciones}
        isEmpty={isEmptyPresentaciones}
        onEditarPresentacion={setPresentacionEditando}
        presentacionEditandoId={presentacionEditando?.id ?? null}
      />

      <PresentacionEditarForm
        presentacionSeleccionada={presentacionEditando}
        onCargarPresentacion={cargarPresentacionParaEdicion}
        onGuardarPresentacion={editarPresentacion}
        onCancelar={() => setPresentacionEditando(null)}
      />
      {/* ===== G1-PRE · Presentaciones · fin (vista) ===== */}
    </section>
  )
}

export default CatalogoPage
