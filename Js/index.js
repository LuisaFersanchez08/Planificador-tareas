import { TaskManager } from './taskManager.js';

// Acá se crea una constante instanciando un nuevo objeto teniendo en cuenta la clase que se importa en taskmanager(), tomamos el molde del pastel para empezar a crear uno.
const taskManager = new TaskManager();

// Acá usamos el DOM, desde el html para organizar y manipular cada ingrediente segun como vaya a ser el pastel, 2 o 3 pisos, etc.
const listaTareas = document.querySelector('#lista-tareas');
const formulario = document.querySelector('#formulario-tareas');

const nombreTarea = document.querySelector('#nombre-tarea');
const estadoTarea = document.querySelector('#estado-tarea');
const descripcionTarea = document.querySelector('#descripcion-tarea');
const categoriaTarea = document.querySelector('#categoria-tarea');

// Contenedores de alertas de validación del HTML
const errorNombre = document.querySelector('#errorNombre');
const errorDescripcion = document.querySelector('#errorDescripcion');
const errorFecha = document.querySelector('#errorFecha');
const errorFecha1 = document.querySelector('#errorFecha1');

// Selección de fechas de nuestro form (DOM)
const fechaInicio = document.querySelector('#fecha-inicio');
const fechaFinal = document.querySelector('#fecha-final');

// Miramos el reloj de la cocina para saber qué día es hoy exactamente
const hoy = new Date();
const anio = hoy.getFullYear();
const mes = String(hoy.getMonth() + 1).padStart(2, '0'); // Sumamos 1 porque enero es 0 en JS
const dia = String(hoy.getDate()).padStart(2, '0');

// Armamos la fecha mínima de hoy en formato estándar "AAAA-MM-DD"
const fechaMinima = `${anio}-${mes}-${dia}`;

// Modificación de fechas para que no deje seleccionar fechas anteriores.
function bloquearFechasPasadas() {
    if (fechaInicio) fechaInicio.min = fechaMinima;
    if (fechaFinal) fechaFinal.min = fechaMinima;
}

// Oculta todas las alertas de error del formulario
function limpiarAlertas() {
    errorNombre?.classList.add('d-none');
    errorDescripcion?.classList.add('d-none');
    errorFecha?.classList.add('d-none');
    errorFecha1?.classList.add('d-none');
}

// Activamos el candado apenas carga la página
bloquearFechasPasadas();

// Regla extra: si eligen una Fecha Inicio más adelante, la Fecha Final no puede ser anterior a esa fecha de inicio
if (fechaInicio && fechaFinal) {
    fechaInicio.addEventListener('change', () => {
        fechaFinal.min = fechaInicio.value || fechaMinima;
        if (fechaFinal.value && fechaFinal.value < fechaFinal.min) {
            fechaFinal.value = fechaFinal.min;
        }
    });
}

// Al hacer clic en "Limpiar", también ocultamos alertas y restauramos fechas mínimas
formulario.addEventListener('reset', () => {
    limpiarAlertas();
    setTimeout(bloquearFechasPasadas, 0);
});

// Envolvemos el arranque en una función async porque ahora traemos los ingredientes desde PostgreSQL
async function iniciarApp() {
    await taskManager.load();
    console.log(taskManager);
    taskManager.mostrarTareas(listaTareas);
}

iniciarApp();

// Tablero mágico con sensor que recibe los ingredientes según el pastel que quieran hacer
formulario.addEventListener('submit', async (event) => {
    // Prevenimos que el formulario recargue la página por defecto
    event.preventDefault();
    limpiarAlertas();

    // Capturamos los ingredientes escritos en el tablero mágico
    const nombre = nombreTarea.value.trim();
    const descripcion = descripcionTarea.value.trim();
    const inicio = fechaInicio ? fechaInicio.value : '';
    const final = fechaFinal ? fechaFinal.value : '';
    const estado = estadoTarea.value || 'PENDIENTE';
    const categoria = categoriaTarea.value;

    let hayErrores = false;

    // Validación de campos vacíos
    if (!nombre) {
        errorNombre?.classList.remove('d-none');
        hayErrores = true;
    }

    if (!descripcion) {
        errorDescripcion?.classList.remove('d-none');
        hayErrores = true;
    }

    // Validación de fechas
    if (!inicio || inicio < fechaMinima) {
        errorFecha?.classList.remove('d-none');
        hayErrores = true;
    }

    if (!final || final < fechaMinima || (inicio && final < inicio)) {
        errorFecha1?.classList.remove('d-none');
        hayErrores = true;
    }

    if (hayErrores) return;

    // Acá añadimos los ingredientes al pastel y esperamos ("await") a que el mesero (Spring Boot) los guarde en PostgreSQL
    await taskManager.addTask(
        nombre,
        descripcion,
        inicio,
        final,
        estado,
        categoria
    );

    // Exhibimos el pastel en la vitrina
    taskManager.mostrarTareas(listaTareas);

    // Se limpia el tablero cada vez que se envía la tarea
    formulario.reset();
});

// Evento para detectar clics en las tarjetas de la vitrina (delegación de eventos)
listaTareas.addEventListener('click', async (event) => {
    const tarjeta = event.target.closest('[data-task-id]');
    if (!tarjeta) return;

    const taskId = Number(tarjeta.dataset.taskId);
    const task = taskManager.getTaskById(taskId);
    if (!task) return;

    // Botón "Completar": pasa el pastel a COMPLETADO, lo tacha y lo actualiza en PostgreSQL
    if (event.target.classList.contains('btn-completar')) {
        task.status = 'COMPLETADO';
        task.completed = true;

        await taskManager.updateTask(task);
        taskManager.mostrarTareas(listaTareas);
    }

    // Botón "Progreso": pasa el pastel a EN_PROGRESO, quita el tachado y lo actualiza en PostgreSQL
    if (event.target.classList.contains('btn-progreso')) {
        task.status = 'EN_PROGRESO';
        task.completed = false;

        await taskManager.updateTask(task);
        taskManager.mostrarTareas(listaTareas);
    }
});




