// Guías educativas por habilidad y por transición de rol para Ruta de aprendizaje.
// Complementan los datos de mercado (`PORQUE` y `RECURSOS` en mercado.js) con
// temario concreto, pasos prácticos, evidencia demostrable y autoevaluación de entrevista.

export const GUIAS_SKILL = {
  'Docker': {
    queEs: 'Permite empaquetar tu aplicación junto con sus librerías y configuración en un contenedor aislado para que funcione igual en tu computadora, en pruebas y en producción.',
    conceptos: [
      { titulo: 'Dockerfile', desc: 'Archivo de texto con las instrucciones (FROM, COPY, RUN, CMD) para construir la imagen de tu servicio.' },
      { titulo: 'Imágenes y contenedores', desc: 'La imagen es la plantilla inmutable; el contenedor es la instancia en ejecución creada a partir de ella.' },
      { titulo: 'Puertos y variables de entorno', desc: 'Exponer tu API al exterior (-p) y pasar credenciales o URLs mediante archivos .env sin guardarlas en el código.' },
      { titulo: 'Docker Compose', desc: 'Orquestar varios contenedores juntos (por ejemplo tu API + PostgreSQL o MySQL) con un solo comando.' },
      { titulo: 'Volúmenes y logs', desc: 'Conservar los datos de la base aunque el contenedor se reinicie y diagnosticar fallos con docker logs.' },
    ],
    pasos: [
      'Instala Docker Desktop y practica los comandos base (build, run, ps, logs, exec, stop) con una API simple.',
      'Crea un Dockerfile multi-etapa para tu proyecto backend y verifica que arranque sin depender de tu entorno local.',
      'Agrega un docker-compose.yml que levante tu API y su base de datos en red interna, y documéntalo en el README.',
    ],
    evidencia: 'Un repositorio en GitHub con Dockerfile y docker-compose.yml funcionales para levantar el proyecto en un solo comando (docker compose up).',
    preguntaEntrevista: '¿Cuál es la diferencia entre una imagen y un contenedor, y para qué usarías un volumen en base de datos?',
  },

  'Cloud (AWS/Azure)': {
    queEs: 'Consiste en desplegar, configurar y monitorear tus aplicaciones y bases de datos en servidores administrados en la nube en lugar de ejecutarlas solo en tu máquina.',
    conceptos: [
      { titulo: 'Cómputo (EC2 / App Service)', desc: 'Servidores virtuales o servicios gestionados donde corre tu backend de forma continua.' },
      { titulo: 'Bases de datos gestionadas (RDS)', desc: 'Instancias de PostgreSQL o MySQL con respaldos automáticos, sin instalar el motor a mano.' },
      { titulo: 'Almacenamiento de archivos (S3 / Blob)', desc: 'Guardar imágenes, PDFs o reportes fuera del servidor de aplicación mediante URLs firmadas o públicas.' },
      { titulo: 'Redes, puertos y permisos (IAM)', desc: 'Grupos de seguridad para abrir solo los puertos necesarios y credenciales con mínimo privilegio.' },
      { titulo: 'Variables de entorno y logs', desc: 'Inyectar secretos de forma segura y revisar registros en CloudWatch o Application Insights.' },
    ],
    pasos: [
      'Crea una cuenta en capa gratuita (AWS o Azure) y configura alertas de facturación en 0 USD antes de lanzar recursos.',
      'Despliega tu API junto con una base de datos gestionada (o contenedor) configurando grupos de seguridad y variables de entorno.',
      'Verifica que la URL pública responda con HTTPS y agrega el diagrama simple de despliegue en el README del repositorio.',
    ],
    evidencia: 'Una API desplegada con URL activa (o captura/diagrama de arquitectura) explicando qué servicio aloja el código, la base y los archivos.',
    preguntaEntrevista: '¿Por qué conviene separar el servidor donde corre la API de la base de datos y del almacenamiento de archivos?',
  },

  'Java': {
    queEs: 'Lenguaje orientado a objetos y fuertemente tipado muy usado en banca, seguros y sistemas empresariales por su estabilidad, rendimiento y ecosistema.',
    conceptos: [
      { titulo: 'POO y diseño por interfaces', desc: 'Encapsulamiento, polimorfismo, composición sobre herencia e interfaces para desacoplar capas.' },
      { titulo: 'Colecciones y Streams', desc: 'Uso eficiente de List, Map, Set y operaciones funcionales (filter, map, collect) de Java moderno.' },
      { titulo: 'Manejo de excepciones', desc: 'Diferenciar excepciones verificadas y no verificadas y centralizar errores en tu aplicación.' },
      { titulo: 'Gestión de dependencias (Maven/Gradle)', desc: 'Estructura estándar de proyecto, ciclo de build y empaquetado de artefactos JAR.' },
    ],
    pasos: [
      'Refuerza colecciones, Optional y Streams resolviendo ejercicios pequeños de transformación de datos.',
      'Organiza un proyecto por capas (controlador, servicio, repositorio) usando interfaces y DTOs.',
      'Escribe pruebas unitarias básicas con JUnit para validar la lógica de negocio de tus servicios.',
    ],
    evidencia: 'Proyecto backend en Java 17+ con arquitectura por capas, DTOs, manejo centralizado de errores y pruebas unitarias.',
    preguntaEntrevista: '¿Para qué sirve Optional en Java y cuál es la diferencia entre una interfaz y una clase abstracta?',
  },

  'Spring Boot': {
    queEs: 'Framework sobre Java que acelera la creación de APIs REST y microservicios encargándose de la configuración, inyección de dependencias y acceso a datos.',
    conceptos: [
      { titulo: 'Inyección de dependencias', desc: 'Contenedor de beans (@Service, @Repository, @RestController) e inyección por constructor.' },
      { titulo: 'Spring Web y validaciones', desc: 'Rutas REST, parámetros, códigos HTTP correctos y validación automática de DTOs (@Valid).' },
      { titulo: 'Spring Data JPA / Hibernate', desc: 'Entidades, repositorios, relaciones entre tablas y prevención del problema N+1 en consultas.' },
      { titulo: 'Manejo global de errores', desc: 'Uso de @ControllerAdvice para devolver respuestas JSON consistentes ante errores.' },
    ],
    pasos: [
      'Construye un CRUD completo conectado a PostgreSQL o MySQL separando entidades JPA de DTOs.',
      'Agrega validaciones de entrada y un manejador global de excepciones con códigos HTTP claros (400, 404, 409).',
      'Documenta los endpoints con OpenAPI (Swagger) y agrega filtros o paginación con Pageable.',
    ],
    evidencia: 'API REST en Spring Boot 3 documentada con Swagger, paginación y pruebas de los endpoints principales.',
    preguntaEntrevista: '¿Por qué no se recomienda exponer directamente las entidades JPA en la respuesta de un controlador REST?',
  },

  'Node.js': {
    queEs: 'Entorno de ejecución de JavaScript en el servidor, muy valorado en startups y puestos remotos por su modelo asíncrono y rapidez para construir APIs.',
    conceptos: [
      { titulo: 'Asincronía y Event Loop', desc: 'Cómo funcionan promesas, async/await y operaciones no bloqueantes de entrada y salida.' },
      { titulo: 'Express o NestJS', desc: 'Definición de rutas, middlewares de autenticación, validación de cuerpos y manejo de errores.' },
      { titulo: 'Acceso a base de datos', desc: 'Conexión segura con consultas parametrizadas o mediante un ORM (Prisma/TypeORM).' },
      { titulo: 'Variables de entorno y estructura', desc: 'Separar configuración, rutas, controladores y servicios para mantener el código legible.' },
    ],
    pasos: [
      'Crea un servidor con Express y TypeScript estructurado en rutas, controladores y servicios.',
      'Conecta el servicio a PostgreSQL con consultas parametrizadas y validación de esquemas (Zod o Joi).',
      'Agrega middleware de manejo de errores y prueba cada endpoint con una colección de Postman.',
    ],
    evidencia: 'API en Node.js con validación de entrada, conexión a PostgreSQL y colección de pruebas en el repositorio.',
    preguntaEntrevista: '¿Por qué una operación pesada de CPU bloquea el Event Loop en Node.js y cómo se maneja?',
  },

  'SQL': {
    queEs: 'Lenguaje estándar para consultar, cruzar y validar datos en bases relacionales (PostgreSQL, MySQL, SQL Server, Oracle).',
    conceptos: [
      { titulo: 'Modelado relacional y claves', desc: 'Claves primarias, foráneas, normalización básica e integridad referencial entre tablas.' },
      { titulo: 'JOINs y filtros', desc: 'INNER JOIN, LEFT JOIN y cuándo una unión duplica filas si no se controla la cardinalidad.' },
      { titulo: 'Agregaciones y subconsultas', desc: 'GROUP BY, HAVING, CASE WHEN y expresiones CTE (WITH) para consultas legibles.' },
      { titulo: 'Índices y rendimiento básico', desc: 'Cómo un índice acelera búsquedas frecuentes y cómo leer un EXPLAIN sencillo.' },
    ],
    pasos: [
      'Practica consultas con múltiples JOINs, GROUP BY y HAVING en ejercicios interactivos (como SQLBolt).',
      'Crea un esquema de 4 a 5 tablas con claves foráneas y responde 10 preguntas reales de negocio con CTEs.',
      'Revisa con EXPLAIN una consulta lenta y mide el cambio al agregar un índice apropiado.',
    ],
    evidencia: 'Script SQL en GitHub con creación de tablas, datos de prueba y consultas documentadas que responden preguntas concretas.',
    preguntaEntrevista: '¿Cuál es la diferencia entre WHERE y HAVING, y entre INNER JOIN y LEFT JOIN?',
  },

  'Git': {
    queEs: 'Sistema de control de versiones indispensable para trabajar en equipo sin sobrescribir cambios y mantener un historial claro de cada entrega.',
    conceptos: [
      { titulo: 'Flujo de trabajo básico', desc: 'status, add, commit con mensajes claros, diff y log para auditar cambios.' },
      { titulo: 'Ramas y Pull Requests', desc: 'Crear una rama por funcionalidad (feature/*), abrir PR y atender revisiones de código.' },
      { titulo: 'Resolución de conflictos', desc: 'Entender qué marca Git al hacer merge o rebase y resolver conflictos sin perder código.' },
      { titulo: 'Buenas prácticas de repositorio', desc: 'Uso correcto de .gitignore para nunca subir contraseñas, node_modules ni archivos compilados.' },
    ],
    pasos: [
      'Configura tu repositorio con .gitignore y haz commits pequeños agrupados por intención.',
      'Simula trabajo en equipo creando dos ramas que editen el mismo archivo y resuelve el conflicto manualmente.',
      'Publica tus proyectos en GitHub con un README claro que explique cómo instalar y probar el código.',
    ],
    evidencia: 'Repositorios públicos en GitHub con historial ordenado de commits, ramas y documentación clara.',
    preguntaEntrevista: '¿Qué diferencia hay entre git merge y git rebase, y cómo evitarías subir un archivo .env por error?',
  },

  'APIs REST': {
    queEs: 'Estilo de arquitectura para comunicar aplicaciones mediante HTTP usando recursos claros, verbos estándar y respuestas JSON predecibles.',
    conceptos: [
      { titulo: 'Recursos y verbos HTTP', desc: 'Uso correcto de GET, POST, PUT, PATCH y DELETE sobre rutas sustantivas (/pedidos, /usuarios).' },
      { titulo: 'Códigos de estado', desc: 'Responder con 200, 201, 204, 400, 401, 403, 404 y 409 según el resultado real de la operación.' },
      { titulo: 'Paginación, filtros y orden', desc: 'Parámetros de consulta (page, limit, sort) para no devolver miles de registros en una sola llamada.' },
      { titulo: 'Contratos y documentación', desc: 'Especificar entradas, salidas y errores en OpenAPI / Swagger para que frontend o móvil integren sin adivinar.' },
    ],
    pasos: [
      'Diseña primero los endpoints, códigos de estado y JSON de ejemplo antes de escribir código.',
      'Implementa validaciones de negocio y paginación en un recurso real (por ejemplo pedidos o movimientos).',
      'Genera la documentación OpenAPI y prueba casos exitosos y de error desde Postman o curl.',
    ],
    evidencia: 'API REST con especificación OpenAPI/Swagger, códigos HTTP consistentes y ejemplos de petición y respuesta.',
    preguntaEntrevista: '¿Cuándo usarías PUT frente a PATCH y qué código HTTP devolverías al crear un recurso nuevo?',
  },

  'Python': {
    queEs: 'Lenguaje versátil usado tanto en servicios backend (FastAPI) como en limpieza, transformación y análisis de datos (pandas).',
    conceptos: [
      { titulo: 'Estructuras y entorno virtual', desc: 'Listas, diccionarios, comprehensions y manejo de dependencias con venv y requirements.txt.' },
      { titulo: 'Manipulación de datos o APIs', desc: 'Lectura de CSV/JSON, limpieza de nulos con pandas o exposición de endpoints tipados con FastAPI.' },
      { titulo: 'Manejo de errores y pruebas', desc: 'Uso de try/except específicos, logging limpio y validaciones con pytest.' },
    ],
    pasos: [
      'Crea un entorno virtual limpio y estructura un script o servicio pequeño separado en módulos.',
      'Practica limpieza de datos reales (fechas, duplicados, nulos) o expón un endpoint REST con FastAPI.',
      'Agrega un archivo requirements.txt y pruebas automáticas con pytest para las funciones críticas.',
    ],
    evidencia: 'Notebook o servicio FastAPI reproducible con entorno documentado y casos de prueba ejecutables.',
    preguntaEntrevista: '¿Por qué es importante usar entornos virtuales en Python y cómo manejas valores nulos al procesar datos?',
  },

  'JavaScript': {
    queEs: 'Lenguaje base de la web moderna: controla la lógica, las interacciones, las llamadas a APIs y el estado en el navegador.',
    conceptos: [
      { titulo: 'ES6+ esencial', desc: 'let/const, desestructuración, spread, módulos import/export y funciones flecha.' },
      { titulo: 'Asincronía real', desc: 'Promesas, async/await, fetch y manejo de errores de red y códigos HTTP.' },
      { titulo: 'Métodos de arreglos', desc: 'map, filter, reduce, find y some para transformar datos sin mutar el estado original.' },
      { titulo: 'DOM y eventos', desc: 'Delegación de eventos, formularios y accesibilidad de interacciones por teclado.' },
    ],
    pasos: [
      'Practica transformar respuestas JSON complejas usando map, filter y reduce sin mutar arreglos.',
      'Construye una vista que consuma una API pública con fetch manejando estados de carga, vacío y error.',
      'Modulariza la lógica de datos separada del renderizado para poder probarla fácilmente.',
    ],
    evidencia: 'Aplicación web interactiva que consume una API real con manejo de carga, errores y búsqueda.',
    preguntaEntrevista: '¿Por qué fetch no rechaza la promesa cuando el servidor responde 404 o 500, y cómo lo controlas?',
  },

  'HTML y CSS': {
    queEs: 'La estructura semántica y el sistema visual de cualquier interfaz web: accesibilidad, maquetación responsive y consistencia visual.',
    conceptos: [
      { titulo: 'HTML semántico', desc: 'Usar header, main, nav, button y etiquetas de formulario reales en vez de divs genéricos.' },
      { titulo: 'Flexbox y CSS Grid', desc: 'Alineación en una dimensión con Flexbox y rejillas adaptables con Grid (auto-fit, minmax).' },
      { titulo: 'Diseño responsive', desc: 'Unidades fluidas (clamp, %, fr), media queries y evitar desbordamientos horizontales.' },
      { titulo: 'Variables CSS y accesibilidad', desc: 'Custom properties para temas, foco visible (:focus-visible) y contraste legible.' },
    ],
    pasos: [
      'Maqueta un layout completo (cabecera, tarjetas y formulario) usando solo Flexbox y CSS Grid sin frameworks.',
      'Prueba tu diseño en 360 px, 768 px y 1280 px verificando que nada se recorte ni genere scroll horizontal.',
      'Navega la página completa solo con Tab y Enter para validar el foco y las etiquetas de formulario.',
    ],
    evidencia: 'Tres pantallas responsive publicadas en GitHub Pages o Vercel sin librerías CSS externas.',
    preguntaEntrevista: '¿Cuándo prefieres CSS Grid sobre Flexbox y por qué importa usar <button> en lugar de un <div> clicable?',
  },

  'React': {
    queEs: 'Biblioteca de componentes declarativos para construir interfaces reactivas manteniendo la UI sincronizada con el estado de los datos.',
    conceptos: [
      { titulo: 'Componentes y props', desc: 'Dividir pantallas en piezas reutilizables con flujo de datos unidireccional.' },
      { titulo: 'Estado y efectos', desc: 'useState para estado local, derivar valores durante el render y usar useEffect solo para efectos externos.' },
      { titulo: 'Listas, formularios y rutas', desc: 'Keys estables, inputs controlados y navegación con React Router.' },
      { titulo: 'Estados de interfaz', desc: 'Modelar explícitamente carga, error, estado vacío y acciones optimistas.' },
    ],
    pasos: [
      'Construye una vista de lista + filtros + detalle con estado limpio sin duplicar datos derivados.',
      'Conecta llamadas a una API manejando cancelación al desmontar y mensajes de error claros.',
      'Agrega rutas y validación accesible de formularios en al menos dos pantallas.',
    ],
    evidencia: 'Aplicación React desplegada (lista, filtros, detalle y formulario) con código limpio y modular.',
    preguntaEntrevista: '¿Por qué no conviene usar el índice del arreglo como key en listas que se filtran o reordenan?',
  },

  'TypeScript': {
    queEs: 'Superconjunto tipado de JavaScript que detecta errores de contrato entre componentes y APIs antes de ejecutar el código.',
    conceptos: [
      { titulo: 'Tipos e interfaces', desc: 'Definir modelos claros para respuestas de API, props de componentes y estados.' },
      { titulo: 'Uniones discriminadas', desc: 'Modelar estados excluyentes (cargando, error, éxito) evitando combinaciones imposibles.' },
      { titulo: 'Genéricos básicos', desc: 'Reutilizar funciones y respuestas paginadas conservando el tipo de sus elementos.' },
      { titulo: 'Tipado estricto', desc: 'Activar strict en tsconfig.json y evitar any usando unknown con narrowing.' },
    ],
    pasos: [
      'Migra un proyecto pequeño de JavaScript a TypeScript empezando por los modelos de datos y respuestas de API.',
      'Elimina todos los any usando interfaces, tipos unión y validación de propiedades opcionales.',
      'Configura strict: true y resuelve todos los avisos del compilador.',
    ],
    evidencia: 'Repositorio React o Node en TypeScript compilando en modo strict sin errores ni usos de any.',
    preguntaEntrevista: '¿Cuál es la diferencia práctica entre unknown y any en TypeScript?',
  },

  'Figma': {
    queEs: 'Herramienta colaborativa de diseño de interfaces que los desarrolladores usan para inspeccionar medidas, tipografías, estados y exportar activos.',
    conceptos: [
      { titulo: 'Inspección de diseño', desc: 'Leer espaciados, tamaños, radios, colores y pesos tipográficos desde el panel de inspección.' },
      { titulo: 'Auto Layout y variantes', desc: 'Interpretar reglas de relleno, separación y estados (hover, activo, deshabilitado) al pasarlos a CSS.' },
      { titulo: 'Exportación de activos', desc: 'Exportar iconos en SVG limpio e imágenes optimizadas en 1x/2x.' },
    ],
    pasos: [
      'Abre un archivo de diseño público en Figma y revisa sus estilos de color, tipografía y espaciado.',
      'Mapea esos estilos a variables CSS en tokens.css antes de empezar a maquetar.',
      'Replica una pantalla completa verificando alineación, estados de error y comportamiento responsive.',
    ],
    evidencia: 'Captura comparativa del diseño en Figma junto a tu implementación en código respetando tokens y espaciados.',
    preguntaEntrevista: '¿Qué revisas en un archivo de Figma antes de empezar a programar una pantalla nueva?',
  },

  'Pruebas funcionales': {
    queEs: 'Disciplina de verificar que un software cumpla los requerimientos de negocio y detecte defectos antes de llegar a usuarios finales.',
    conceptos: [
      { titulo: 'Casos de prueba y criterios', desc: 'Redactar precondiciones, pasos reproducibles, datos de entrada y resultado esperado.' },
      { titulo: 'Técnicas de diseño', desc: 'Partición de equivalencia, valores límite y flujos alternos o de error.' },
      { titulo: 'Reporte de defectos', desc: 'Documentar severidad, prioridad, pasos exactos, entorno y evidencia visual.' },
      { titulo: 'Pruebas de regresión y humo', desc: 'Verificar que una corrección no haya roto flujos críticos existentes.' },
    ],
    pasos: [
      'Elige una aplicación web real y redacta una matriz de 15 casos cubriendo flujo feliz, bordes y errores.',
      'Ejecuta la matriz registrando evidencia (capturas y estado) de cada caso.',
      'Redacta al menos 3 reportes de defecto completos con pasos reproducibles y resultado esperado vs. obtenido.',
    ],
    evidencia: 'Plan y matriz de casos de prueba con ejecuciones documentadas y ejemplos de reporte de incidencias.',
    preguntaEntrevista: '¿Qué diferencia hay entre severidad y prioridad de un defecto, y cómo pruebas un campo numérico de 1 a 100?',
  },

  'Jira': {
    queEs: 'Plataforma estándar para gestionar historias de usuario, tableros ágiles, trazabilidad de pruebas y ciclo de vida de defectos.',
    conceptos: [
      { titulo: 'Flujo de trabajo (Workflow)', desc: 'Estados de un ticket desde Por hacer y En curso hasta QA, Reabierto y Cerrado.' },
      { titulo: 'Trazabilidad', desc: 'Vincular cada defecto o caso de prueba con su historia de usuario y versión (release).' },
      { titulo: 'Filtros y tableros', desc: 'Usar filtros rápidos y JQL básico para revisar bloqueantes o pendientes del sprint.' },
    ],
    pasos: [
      'Crea un proyecto gratuito en Jira y organiza un sprint de ejemplo con historias y subtareas de QA.',
      'Registra defectos vinculados a las historias con etiquetas, severidad y capturas adjuntas.',
      'Practica filtros JQL simples por estado, prioridad y asignado.',
    ],
    evidencia: 'Tablero de práctica documentado con flujo de estados y ejemplos de tickets bien redactados.',
    preguntaEntrevista: '¿Qué información mínima debe llevar un bug en Jira para que el desarrollador pueda reproducirlo sin repreguntar?',
  },

  'Automatización con Selenium': {
    queEs: 'Automatización de flujos de navegador para ejecutar pruebas de regresión repetitivas de forma rápida y consistente en cada despliegue.',
    conceptos: [
      { titulo: 'Localizadores estables', desc: 'Priorizar data-testid, id o atributos accesibles y evitar XPaths frágiles dependientes del layout.' },
      { titulo: 'Esperas explícitas', desc: 'Usar WebDriverWait con condiciones esperadas en lugar de pausas fijas (Thread.sleep).' },
      { titulo: 'Page Object Model (POM)', desc: 'Separar los selectores y acciones de cada pantalla de las aserciones de prueba.' },
      { titulo: 'Aserciones y reportes', desc: 'Validar textos, estados visibles y generar evidencia automática cuando falla un test.' },
    ],
    pasos: [
      'Configura Selenium WebDriver con Java (JUnit/TestNG) o Python (pytest) y automatiza un flujo de login.',
      'Refactoriza las pruebas usando el patrón Page Object Model y esperas explícitas.',
      'Automatiza 4 o 5 flujos críticos (búsqueda, carrito, validaciones) y súbelos a GitHub con instrucciones de ejecución.',
    ],
    evidencia: 'Suite automatizada en GitHub con patrón Page Object, esperas explícitas y README para correrla en un comando.',
    preguntaEntrevista: '¿Por qué es mala práctica usar sleep fijos en Selenium y qué ventaja aporta el Page Object Model?',
  },

  'Pruebas de API': {
    queEs: 'Validación directa de servicios backend (contratos JSON, códigos HTTP, seguridad y tiempos de respuesta) sin depender de la interfaz gráfica.',
    conceptos: [
      { titulo: 'Peticiones y autenticación', desc: 'Configurar cabeceras, tokens Bearer, parámetros y variables de entorno en Postman.' },
      { titulo: 'Aserciones automatizadas', desc: 'Validar código de estado, estructura del JSON, tipos de datos y mensajes de error.' },
      { titulo: 'Casos negativos y borde', desc: 'Probar campos faltantes, tipos inválidos, permisos insuficientes (401/403) y duplicados (409).' },
      { titulo: 'Ejecución por consola (Newman)', desc: 'Correr colecciones completas automáticamente como parte de una verificación previa a producción.' },
    ],
    pasos: [
      'Crea una colección en Postman con entornos (dev/prod) y variables reutilizables (baseUrl, token).',
      'Agrega scripts de prueba en cada endpoint validando código HTTP, campos obligatorios y casos de error.',
      'Exporta la colección al repositorio y ejecútala desde consola con Newman generando un reporte.',
    ],
    evidencia: 'Colección de Postman versionada en GitHub con pruebas positivas/negativas y reporte de ejecución.',
    preguntaEntrevista: '¿Qué pruebas harías a un endpoint POST /pagos más allá de verificar que devuelve 201?',
  },

  'Excel avanzado': {
    queEs: 'Herramienta central en equipos comerciales, financieros y operativos para limpiar archivos, cruzar tablas y armar reportes repetibles.',
    conceptos: [
      { titulo: 'Búsquedas y referencias', desc: 'BUSCARX / INDICE+COINCIDIR y manejo limpio de errores con SI.ERROR.' },
      { titulo: 'Tablas dinámicas', desc: 'Resumir grandes volúmenes por fecha, categoría o sede con segmentadores y campos calculados.' },
      { titulo: 'Power Query', desc: 'Automatizar limpieza, unión de varios archivos y transformación de columnas sin repetir pasos manuales.' },
      { titulo: 'Validación y formato', desc: 'Tablas estructuradas, validación de datos y gráficos claros orientados a decisión.' },
    ],
    pasos: [
      'Toma un dataset de ventas en CSV y límpialo usando Power Query (tipos, duplicados, columnas derivadas).',
      'Construye un reporte con 3 tablas dinámicas conectadas a segmentadores de fecha y ciudad.',
      'Verifica que al reemplazar el archivo de entrada el reporte completo se actualice con un solo clic.',
    ],
    evidencia: 'Libro de Excel con flujo de Power Query y panel de tablas dinámicas listo para actualizarse con nuevos datos.',
    preguntaEntrevista: '¿Cuándo conviene usar Power Query en lugar de fórmulas manuales para preparar un reporte mensual?',
  },

  'Power BI': {
    queEs: 'Plataforma de inteligencia de negocios para modelar datos de múltiples fuentes, calcular KPIs con DAX y publicar tableros interactivos.',
    conceptos: [
      { titulo: 'Modelo estrella', desc: 'Separar tablas de hechos (ventas, transacciones) y dimensiones (fecha, cliente, producto) con relaciones 1 a muchos.' },
      { titulo: 'Transformación en Power Query', desc: 'Limpiar y tipar datos antes de cargarlos al modelo para evitar medidas lentas.' },
      { titulo: 'Medidas en DAX', desc: 'Uso correcto de SUM, CALCULATE, DIVIDE y funciones de inteligencia de tiempo (mes anterior, acumulado).' },
      { titulo: 'Diseño de tablero', desc: 'Jerarquía visual: KPIs clave arriba, tendencias al centro y detalle filtrable abajo.' },
    ],
    pasos: [
      'Conecta dos o tres tablas relacionadas y arma un modelo estrella incluyendo una tabla Calendario.',
      'Escribe 5 medidas DAX de negocio (ingresos, margen, variación mensual, ticket promedio) usando DIVIDE.',
      'Diseña una página ejecutiva limpia, sin sobrecarga de gráficos, y documenta los hallazgos principales.',
    ],
    evidencia: 'Archivo .pbix (y capturas o enlace publicado) con modelo estrella, medidas DAX y resumen de conclusiones.',
    preguntaEntrevista: '¿Cuál es la diferencia entre una columna calculada y una medida en DAX, y cuándo usarías cada una?',
  },

  'Estadística': {
    queEs: 'Base analítica para resumir datos sin sesgos, distinguir variaciones normales de cambios reales y respaldar decisiones de negocio.',
    conceptos: [
      { titulo: 'Tendencia central y dispersión', desc: 'Cuándo usar mediana y percentiles en vez de promedio (por ejemplo en sueldos o tiempos de entrega).' },
      { titulo: 'Tasas y comparaciones justas', desc: 'Comparar proporciones sobre denominadores equivalentes y cuidar tamaños de muestra pequeños.' },
      { titulo: 'Correlación vs. causalidad', desc: 'Evitar concluir que una variable causa otra solo porque se mueven juntas.' },
      { titulo: 'Pruebas A/B básicas', desc: 'Formular hipótesis, definir métrica objetivo y entender significancia antes de declarar un ganador.' },
    ],
    pasos: [
      'Analiza un conjunto de datos con valores extremos comparando promedio, mediana y percentiles 25/75.',
      'Revisa un caso de prueba A/B calculando tamaño de muestra, conversión y diferencia observada.',
      'Redacta las limitaciones de los datos antes de presentar cualquier conclusión.',
    ],
    evidencia: 'Análisis breve documentando distribución, percentiles y cautelas estadísticas sobre un dataset real.',
    preguntaEntrevista: '¿Por qué la mediana suele describir mejor un sueldo típico que el promedio aritmético?',
  },

  'Comunicar resultados': {
    queEs: 'Capacidad de transformar consultas y gráficos en recomendaciones claras y accionables para perfiles no técnicos.',
    conceptos: [
      { titulo: 'Estructura de pirámide', desc: 'Empezar por la conclusión y la recomendación antes de mostrar el detalle técnico.' },
      { titulo: 'Gráfico con mensaje', desc: 'Cada gráfico responde una sola pregunta y lleva un título que resume el hallazgo.' },
      { titulo: 'Contexto y supuestos', desc: 'Aclarar periodo analizado, tamaño de muestra y qué queda fuera del análisis.' },
    ],
    pasos: [
      'Toma tu último análisis técnico y resúmelo en un memo de una sola página con conclusión al inicio.',
      'Reemplaza títulos genéricos («Ventas por mes») por hallazgos concretos («Las ventas crecieron 18% en Q3»).',
      'Practica explicar la recomendación en 3 minutos sin usar jerga de bases de datos o código.',
    ],
    evidencia: 'Memo ejecutivo de una página adjunto a tu análisis o tablero con hallazgos y acciones concretas.',
    preguntaEntrevista: 'Si un gerente te da 3 minutos para presentar un análisis complejo, ¿en qué orden presentarías la información?',
  },

  'Inglés intermedio': {
    queEs: 'Nivel funcional para leer documentación oficial, mensajes de error, issues de GitHub y cursos técnicos actualizados sin depender de traducciones.',
    conceptos: [
      { titulo: 'Vocabulario técnico frecuente', desc: 'Términos de documentación (deprecated, payload, middleware, concurrency, edge case).' },
      { titulo: 'Lectura de documentación y errores', desc: 'Buscar soluciones directamente en docs oficiales y entender stack traces completos.' },
      { titulo: 'Escritura técnica breve', desc: 'Redactar nombres de variables, mensajes de commit y descripciones de Pull Requests claros.' },
    ],
    pasos: [
      'Cambia el idioma de tu IDE y consulta siempre la documentación oficial en inglés primero.',
      'Escribe los README y mensajes de commit de tus proyectos personales en inglés claro y directo.',
      'Dedica 15 minutos diarios a leer un artículo técnico corto anotando 5 términos nuevos.',
    ],
    evidencia: 'Repositorios con documentación técnica y commits redactados en inglés claro.',
    preguntaEntrevista: '¿Cómo sueles investigar un error técnico nuevo cuando la documentación en español está desactualizada?',
  },
};

export const GUIAS_ROL_TRANSICION = {
  'desarrollador-backend-jr': 'Diseñas APIs, lógica de negocio y modelos de datos en el servidor, cuidando rendimiento, seguridad y despliegue.',
  'desarrollador-frontend-jr': 'Construyes las pantallas y flujos que usa el cliente final: componentes reactivos, consumo de APIs, accesibilidad y diseño responsive.',
  'analista-qa': 'Aseguras la calidad antes de cada entrega diseñando casos de prueba, validando datos en SQL y automatizando regresiones.',
  'analista-datos-jr': 'Transformas datos operativos en reportes, tableros y recomendaciones de negocio mediante SQL, Excel, Power BI y Python.',
};

export const GUIAS_SIGUIENTE_NIVEL = {
  Microservicios: 'Separar un sistema grande en servicios independientes por dominio, con su propia base de datos, contratos de API claros y manejo de fallos entre servicios.',
  'Testing con JUnit': 'Escribir pruebas unitarias y de integración automatizadas (JUnit 5 + Mockito) para verificar lógica de negocio antes de desplegar a producción.',
  'CI/CD': 'Automatizar compilación, pruebas y despliegue con pipelines (GitHub Actions o GitLab CI) para entregar cambios frecuentes sin pasos manuales.',
  'Mensajería (colas)': 'Desacoplar procesos pesados o asíncronos mediante colas y eventos (RabbitMQ, SQS o Kafka) con reintentos y manejo de mensajes fallidos.',
};
