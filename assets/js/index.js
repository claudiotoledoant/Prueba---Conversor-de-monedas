// Variables de control global para la API y la instancia del gráfico
const API_URL = "https://mindicador.cl/api";
let chartInstance = null;

// Captura de elementos de la interfaz
const inputMonto = document.querySelector("#monto-clp");
const selectMoneda = document.querySelector("#moneda-select");
const btnBuscar = document.querySelector("#btn-buscar");
const resultadoHTML = document.querySelector("#resultado");
const errorHTML = document.querySelector("#error-mensaje");

// REQUERIMIENTO 1 y 4: Consumo de la API con manejo de errores try-catch
async function obtenerDatosMoneda(codigoMoneda) {
    try {
        errorHTML.innerHTML = ""; // Limpiamos errores previos si los hubiera
        
        // Ejecución de la consulta HTTP mediante fetch
        const response = await fetch(`${API_URL}/${codigoMoneda}`);
        
        if (!response.ok) {
            throw new Error("No se pudo obtener una respuesta correcta del servidor.");
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        // Renderizado del error directamente en el DOM en caso de caídas o fallas de red
        errorHTML.innerHTML = `⚠️ Error al consultar los datos: ${error.message}`;
        resultadoHTML.innerHTML = "";
    }
}

// REQUERIMIENTO 5: Construcción y actualización del gráfico con los últimos 10 días
function renderizarGrafico(fechas, valores, nombreMoneda) {
    const ctx = document.getElementById("historial-chart").getContext("2d");

    // Si ya existe un gráfico previo en pantalla, lo destruimos para evitar sobreescritura visual
    if (chartInstance) {
        chartInstance.destroy();
    }

    // Instanciamos el plugin de Chart.js configurando ejes y colores
    chartInstance = new Chart(ctx, {
        type: "line",
        data: {
            labels: fechas,
            datasets: [{
                label: `Historial Últimos 10 días - ${nombreMoneda.toUpperCase()}`,
                data: valores,
                borderColor: "#ff4d6d",
                backgroundColor: "rgba(255, 77, 109, 0.1)",
                borderWidth: 2,
                pointRadius: 3,
                tension: 0.2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: false
                }
            }
        }
    });
}

// REQUERIMIENTO 2 y 3: Cálculo del cambio monetario y procesamiento general
btnBuscar.addEventListener("click", async () => {
    const monto = parseFloat(inputMonto.value);
    const moneda = selectMoneda.value;

    // Validaciones de seguridad en los campos de entrada
    if (isNaN(monto) || monto <= 0) {
        alert("Por favor, ingrese un monto válido mayor a cero.");
        return;
    }
    if (moneda === "") {
        alert("Por favor, seleccione una moneda para realizar la conversión.");
        return;
    }

    // Llamamos a la función asíncrona fetch
    const datosMoneda = await obtenerDatosMoneda(moneda);

    if (datosMoneda) {
        // Extraemos el valor actual de la moneda (primer elemento del arreglo 'serie')
        const valorActual = datosMoneda.serie[0].valor;
        
        // Calculamos el cambio correspondiente
        const conversionTotal = monto / valorActual;

        // Formateamos el resultado de forma limpia según el tipo seleccionado
        resultadoHTML.innerHTML = `Resultado: $${conversionTotal.toFixed(2)}`;

        // --- PROCESAMIENTO DE DATOS HISTÓRICOS (ÚLTIMOS 10 DÍAS) ---
        // Cortamos los primeros 10 elementos de la serie histórica recibida
        const ultimosDiezRegistros = datosMoneda.serie.slice(0, 10).reverse();

        // Mapeamos las fechas formateándolas a cadenas cortas de lectura humana (DD/MM)
        const listaFechas = ultimosDiezRegistros.map(registro => {
            const fechaObjeto = new Date(registro.fecha);
            return `${fechaObjeto.getDate()}/${fechaObjeto.getMonth() + 1}`;
        });

        // Mapeamos los valores numéricos de cotización correspondientes
        const listaValores = ultimosDiezRegistros.map(registro => registro.valor);

        // Desplegamos el gráfico interactivo en pantalla
        renderizarGrafico(listaFechas, listaValores, moneda);
    }
});