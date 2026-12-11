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

// Selección de fechas de nuestro form ( DOM) 
const todosLosInputsFecha = formulario.querySelectorAll('input[type="date"]');
const fechaInicio = todosLosInputsFecha[0]; // El primer calendario del formulario (Fecha Inicio)
const fechaFinal = document.querySelector('#fecha-final') || todosLosInputsFecha[1]; // El segundo calendario (Fecha Final)


// Miramos el reloj de la cocina para saber qué día es hoy exactamente
const hoy = new Date();
const anio = hoy.getFullYear();
const mes = String(hoy.getMonth() + 1).padStart(2, '0'); // Sumamos 1 porque enero es 0 en JS
const dia = String(hoy.getDate()).padStart(2, '0');

// Armamos la fecha mínima de hoy en formato estándar "AAAA-MM-DD"
const fechaMinima = `${anio}-${mes}-${dia}`;


//Modificación de fechas para que no deje seleccionar fechas anteriores.
function bloquearFechasPasadas() {
    if (fechaInicio) fechaInicio.min = fechaMinima;
    if (fechaFinal) fechaFinal.min = fechaMinima;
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

// Envolvemos el arranque en una función async porque ahora traemos los ingredientes desde PostgreSQL
async function iniciarApp() {
    // Luego cargamos las tareas que trae desde PostgreSQL, es decir, nos traemos los diferentes pasteles guardados en la despensa del servidor.
    await taskManager.load();

    // Acá imprime lo que se guarda en taskManager la constante, es decir, le tomamos una foto a la bandeja de pasteles.
    console.log(taskManager);

    // Acá decimos, muéstrame los pasteles que tenemos guardados (exhibimos en la vitrina).
    taskManager.mostrarTareas(listaTareas);
}

iniciarApp();

// Tablero mágico con sensor que recibe los ingredientes según el pastel que quieran hacer
formulario.addEventListener('submit', async (event) => {
    // Prevenimos que el formulario recargue la página por defecto
    event.preventDefault();

    // Capturamos los ingredientes escritos en el tablero mágico
    const nombre = nombreTarea.value;
    const descripcion = descripcionTarea.value;
    const inicio = fechaInicio ? fechaInicio.value : '';
    const final = fechaFinal ? fechaFinal.value : '';
    const estado = estadoTarea.value;
    const categoria = categoriaTarea.value;

    // Filtro de seguridad en el mostrador: revisamos AMBAS fechas por si alguien las escribió con el teclado
    if ((inicio && inicio < fechaMinima) || (final && final < fechaMinima)) {
        alert('No puedes seleccionar fechas anteriores a hoy.');
        return;
    }

    if (inicio && final && final < inicio) {
        alert('La fecha final no puede ser anterior a la fecha de inicio.');
        return;
    }

    // Acá añadimos los ingredientes al pastel y esperamos ("await") a que el mesero (Spring Boot) los guarde en PostgreSQL
    await taskManager.addTask(
        nombre,
        descripcion,
        final,
        estado,
        categoria
    );

    // Exhibimos el pastel en la vitrina
    taskManager.mostrarTareas(listaTareas);

    // Se limpia el tablero cada vez que se envía la tarea
    formulario.reset();

    // Volvemos a poner el candado en AMBAS fechas después de limpiar el tablero
    bloquearFechasPasadas();
});

// Evento para detectar clics en las tarjetas de la vitrina (delegación de eventos)
listaTareas.addEventListener('click', async (event) => {

    // Botón "Completar": pasa el pastel a DONE, lo tacha y lo actualiza en PostgreSQL
    if (event.target.classList.contains('btn-completar')) {

        const tarjeta = event.target.parentElement.parentElement;
        const taskId = Number(tarjeta.dataset.taskId);
        const task = taskManager.getTaskById(taskId);

        if (task) {
            task.status = 'COMPLETADO';
            task.completed = true;

            await taskManager.updateTask(task);
            taskManager.mostrarTareas(listaTareas);
        }
    }

    //  Botón "Progreso": pasa el pastel a IN PROGRESS, quita el tachado y lo actualiza en PostgreSQL
    if (event.target.classList.contains('btn-progreso')) {

        const tarjeta = event.target.parentElement.parentElement;
        const taskId = Number(tarjeta.dataset.taskId);
        const task = taskManager.getTaskById(taskId);

        if (task) {
            task.status = 'EN PROGRESO';
            task.completed = false;

            await taskManager.updateTask(task);
            taskManager.mostrarTareas(listaTareas);
        }
    }

});




