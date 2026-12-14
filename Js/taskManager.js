// Dirección de la cocina/mostrador de Spring Boot donde recibe los pedidos TaskController
const API_URL = 'http://localhost:8080/api/tasks';

// Exportamos el molde principal del pastel para que index.js pueda importarlo y usarlo
export class TaskManager {

    // Constructor prepara la bandeja vacía cuando sacamos el molde nuevo.
    constructor() {
        this.tasks = [];
    }

    // 1. CARGAR TAREAS: Vamos a la despensa de PostgreSQL y traemos todos los pasteles que ya estaban horneados y guardados
    async load() {
        try {
            // Le pedimos al mesero (Spring Boot) la lista completa de tareas
            const response = await fetch(API_URL);

            // Si el servidor responde con algún problema, detenemos aquí y saltamos al catch
            if (!response.ok) throw new Error('Error al cargar tareas');

            // Convertimos el paquete JSON que nos entrega el mesero en nuestra lista de pasteles en JavaScript
            this.tasks = await response.json();
        } catch (error) {
            console.error('Error en load():', error);
        }
    }

    // 2. AÑADIR TAREA: Tomamos los ingredientes nuevos del formulario, armamos el pastel y lo mandamos a hornear y guardar en PostgreSQL
    async addTask(name, description, dueDate, status, category) {
        // Preparamos el paquete con los mismos nombres exactos que espera el molde Task.java en el backend
        const nuevaTarea = {
            name: name,
            description: description,
            dueDate: dueDate || null, // Si no pusieron fecha final, enviamos null para que Java no se confunda
            status: status || 'PENDIENTE',
            category: category || null,
            completed: status === 'COMPLETADO'
        };

        try {
            // Enviamos el pedido por POST al mostrador de Spring Boot
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    // Le avisamos al mesero que los ingredientes van empacados en formato JSON
                    'Content-Type': 'application/json'
                },
                // Empacamos el objeto JS como texto JSON para que pueda viajar hasta el servidor
                body: JSON.stringify(nuevaTarea)
            });

            if (!response.ok) {
                const detalleError = await response.text();
                throw new Error(`Error al guardar la tarea (${response.status}): ${detalleError}`);
            }

            // Recibimos de vuelta el pastel ya horneado, que ahora sí trae el ID real que le asignó PostgreSQL
            const tareaGuardada = await response.json();

            // Ponemos ese pastel recién salido en nuestra bandeja local (this.tasks) para exhibirlo de inmediato
            this.tasks.push(tareaGuardada);
        } catch (error) {
            console.error('Error en addTask():', error);
        }
    }

    // 3. ACTUALIZAR TAREA: Le avisa a PostgreSQL cuando decoramos o terminamos un pastel (ej. cambiarlo a COMPLETADO o EN_PROGRESO)
    async updateTask(task) {
        try {
            // Vamos directo a la ficha de ese pastel usando su ID (ej. http://localhost:8080/api/tasks/1)
            const response = await fetch(`${API_URL}/${task.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                // Enviamos el pastel con sus datos actualizados para que se sobrescriba en la base de datos
                body: JSON.stringify(task)
            });

            if (!response.ok) throw new Error('Error al actualizar la tarea');
        } catch (error) {
            console.error('Error en updateTask():', error);
        }
    }

    // Busca y saca de la bandeja un pastel específico mirando su etiqueta (taskId)
    getTaskById(taskId) {
        return this.tasks.find(task => task.id === taskId);
    }

    // 4. BORRAR TAREA: Tira el pastel de la despensa de PostgreSQL y luego lo quita de nuestra bandeja
    async deleteTask(taskId) {
        try {
            // Le decimos al mesero que elimine en la base de datos el pastel con ese ID
            const response = await fetch(`${API_URL}/${taskId}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Error al eliminar tarea');

            // Filtramos nuestra bandeja local para dejar todos los pasteles menos el que acabamos de borrar
            this.tasks = this.tasks.filter(task => task.id !== taskId);
        } catch (error) {
            console.error('Error en deleteTask():', error);
        }
    }

    // De la vitrina toma cada pastel de la bandeja (this.tasks) y le arma su tarjeta visual en el HTML
    mostrarTareas(contenedor) {
        // Limpiamos primero la vitrina para no repetir pasteles que ya estaban exhibidos
        contenedor.innerHTML = '';

        this.tasks.forEach((task) => {

            // Creamos el espacio donde irá acomodada cada tarjeta
            const columna = document.createElement('div');
            columna.className = 'col-auto';

            // Armamos la estructura de la tarjeta pegándole en data-task-id el número real que le dio PostgreSQL
            columna.innerHTML = `
                <div class="card mb-3 tarjeta-tarea"
                     data-task-id="${task.id}">

                    <div class="card-body1 p-2">

                        <div class="d-flex justify-content-between">
                            <span class="span p-1 my-2 categoria"></span>

                            <span class="span p-1 my-2 estado"></span>
                        </div>

                        <h5 class="card-title"></h5>

                        <p class="card-text"></p>

                        <button type="button"
                            class="btn btn-light btn-sm mb-3 btn-completar">
                            Completar
                        </button>

                        <button type="button"
                            class="btn btn-light btn-sm mb-3 btn-progreso">
                            Progreso
                        </button>

                        <button type="button"
                            class="btn btn-light btn-sm mb-3 btn-eliminar">
                            Borrar
                        </button>

                    </div>
                </div>
            `;

            // Colocamos cada ingrediente en su etiqueta correspondiente dentro de la tarjeta
            columna.querySelector('.categoria').textContent =
                task.category || 'Sin categoría';

            columna.querySelector('.estado').textContent =
                task.status;

            columna.querySelector('.card-title').textContent =
                task.name;

            columna.querySelector('.card-text').textContent =
                task.description;

            const botonEliminar =
                columna.querySelector('.btn-eliminar');

            const tarjeta =
                columna.querySelector('.tarjeta-tarea');

            // Si el pastel ya venía marcado como completado desde PostgreSQL, le ponemos su estilo visual
            if (task.completed) {
                tarjeta.classList.add('completada');
            }

            // Cuando presionan el botón Borrar, esperamos ("await") a que PostgreSQL la elimine y volvemos a exhibir la vitrina
            botonEliminar.addEventListener('click', async () => {
                await this.deleteTask(task.id);
                this.mostrarTareas(contenedor);
            });

            // Ponemos la tarjeta ya armada dentro de la vitrina principal en el DOM
            contenedor.appendChild(columna);
        });
    }
}
