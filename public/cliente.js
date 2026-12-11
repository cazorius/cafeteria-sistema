let productos = [];
let carrito = [];
let categoriaActual = "Todos";
let pedidoActivoId = null;

async function cargarProductos() {
  const grid = document.getElementById("lista-productos");
  try {
    const res = await fetch("/api/productos");
    const data = await res.json();

    if (!res.ok || !Array.isArray(data)) {
      throw new Error(data.error || "No se pudieron cargar los productos");
    }

    productos = data;
    renderCategorias();
    renderProductos();
  } catch (err) {
    console.error("Error cargando menú:", err);
    if (grid) {
      grid.innerHTML = `<p style="color:#dc2626;">Error al cargar el menú: ${err.message}</p>`;
    }
  }
}

function renderCategorias() {
  const cats = ["Todos", ...new Set(productos.map((p) => p.categoria))];
  const contenedor = document.getElementById("categorias");
  contenedor.innerHTML = cats
    .map(
      (c) => `
      <button class="cat-btn ${c === categoriaActual ? "active" : ""}" onclick="filtrarCategoria('${c}')">
        ${c}
      </button>
    `
    )
    .join("");
}

function filtrarCategoria(cat) {
  categoriaActual = cat;
  renderCategorias();
  renderProductos();
}

function renderProductos() {
  const filtrados =
    categoriaActual === "Todos"
      ? productos
      : productos.filter((p) => p.categoria === categoriaActual);

  const grid = document.getElementById("lista-productos");
  grid.innerHTML = filtrados
    .map(
      (p) => `
      <div class="card ${p.disponible === 0 ? "agotado" : ""}">
        <div>
          <div class="card-top">
            <span class="card-emoji">${p.imagen}</span>
            <span class="badge">${p.categoria}</span>
          </div>
          <h3>${p.nombre}</h3>
          <p>${p.descripcion}</p>
        </div>
        <div class="card-bottom">
          <span class="precio">$${Number(p.precio).toFixed(2)}</span>
          ${
            p.disponible === 1
              ? `<button class="btn-primary" onclick="agregarCarrito(${p.id})">+ Agregar</button>`
              : `<span style="color:#dc2626; font-size:0.8rem; font-weight:bold;">AGOTADO</span>`
          }
        </div>
      </div>
    `
    )
    .join("");
}

function agregarCarrito(id) {
  const prod = productos.find((p) => p.id === id);
  if (!prod) return;

  const existente = carrito.find((item) => item.id === id);
  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({ ...prod, cantidad: 1 });
  }
  renderCarrito();
}

function cambiarCantidad(id, delta) {
  carrito = carrito
    .map((item) => (item.id === id ? { ...item, cantidad: item.cantidad + delta } : item))
    .filter((item) => item.cantidad > 0);
  renderCarrito();
}

function renderCarrito() {
  const cont = document.getElementById("carrito-items");
  const totalEl = document.getElementById("carrito-total");
  const btnConfirmar = document.getElementById("btn-confirmar");

  if (carrito.length === 0) {
    cont.innerHTML = `<p style="color:#6b5e55; font-size:0.85rem;">Tu carrito está vacío.</p>`;
    totalEl.textContent = "$0.00";
    btnConfirmar.disabled = true;
    return;
  }

  let total = 0;
  cont.innerHTML = carrito
    .map((item) => {
      const subtotal = item.precio * item.cantidad;
      total += subtotal;
      return `
        <div class="carrito-item">
          <div>
            <strong style="font-size:0.9rem;">${item.nombre}</strong>
            <div style="font-size:0.8rem; color:#6b5e55;">$${subtotal.toFixed(2)}</div>
          </div>
          <div class="qty-controls">
            <button class="qty-btn" onclick="cambiarCantidad(${item.id}, -1)">-</button>
            <span><strong>${item.cantidad}</strong></span>
            <button class="qty-btn" onclick="cambiarCantidad(${item.id}, 1)">+</button>
          </div>
        </div>
      `;
    })
    .join("");

  totalEl.textContent = `$${total.toFixed(2)}`;
  btnConfirmar.disabled = false;
}

document.getElementById("form-pedido").addEventListener("submit", async (e) => {
  e.preventDefault();
  const cliente_nombre = document.getElementById("cliente-nombre").value.trim();
  const tipo_entrega = document.getElementById("tipo-entrega").value;
  const total = carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);

  if (!cliente_nombre || carrito.length === 0) return;

  const res = await fetch("/api/pedidos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      cliente_nombre,
      tipo_entrega,
      items: carrito.map((i) => ({ nombre: i.nombre, cantidad: i.cantidad, precio: i.precio })),
      total,
    }),
  });

  const data = await res.json();
  if (data.ok) {
    pedidoActivoId = data.id;
    document.getElementById("banner-pedido").style.display = "block";
    document.getElementById("banner-titulo").textContent = `Pedido #${data.id} — ${cliente_nombre}`;
    document.getElementById("banner-estado").innerHTML = `Estado actual: <strong>PENDIENTE</strong>`;
    carrito = [];
    renderCarrito();
  }
});

function cerrarBanner() {
  document.getElementById("banner-pedido").style.display = "none";
  pedidoActivoId = null;
}

// Consultar estado del pedido cada 4 segundos
setInterval(async () => {
  if (!pedidoActivoId) return;
  const res = await fetch("/api/pedidos");
  const pedidos = await res.json();
  const miPedido = pedidos.find((p) => p.id === pedidoActivoId);
  if (miPedido) {
    document.getElementById("banner-estado").innerHTML = `Estado actual: <strong>${miPedido.estado.toUpperCase()}</strong>`;
  }
}, 4000);

cargarProductos();
