// Guiones y chuleta, sacados del Manual de ventas GrowthApex (versión en español).
// Lo que va entre [corchetes] se rellena con el lead abierto en "Hoy".
window.GUION = [
  {
    id: 'frio', title: 'Llamada en frío (España)', items: [
      { h: '1. Apertura', t: '“Hola, buenos días, ¿[Nombre del dueño]?”', tip: 'Busca el nombre antes de marcar: respuestas a reseñas de Google, Instagram o el CRM. Nunca abras con “¿hablo con el dueño?”. Sin nombre: “Hola, buenos días, ¿hablo con [Negocio]? … ¿Con quién hablo?”. Tono tranquilo, despacio, como quien llama a un conocido.' },
      { h: '2. Quién eres', t: '“Soy [tu nombre], de GrowthApex, una agencia española. ¿Me das 20 segundos y te cuento por qué te llamo?”', tip: 'Si se queja de la llamada: “Tranquilo, eres libre de colgar o de decirme que no os volvamos a llamar, y lo apunto. Pero son 20 segundos: ya os hemos hecho una web que podéis ver gratis. ¿Te la enseño?” Si aun así pide que no le llamemos, márcalo en la app.' },
      { h: '2 (prueba A/B). Apertura B', t: '“Soy [tu nombre], de GrowthApex. ¿Quieres la buena noticia o la mala? … La mala: es una llamada en frío. La buena: está muy bien preparada, y si me das 20 segundos te explico por qué.”', tip: 'Es la prueba 1: lunes, miércoles y viernes la normal; martes y jueves esta. Escribe “Apertura B” en las notas de cada llamada que la uses. Dura hasta tener 20 dueños con cada una.' },
      { h: '3. El detalle, y te callas', t: '“He visto que [Negocio] tiene [reseñas] reseñas con un [nota] en Google, pero no tenéis web propia. ¿Hay algún motivo en concreto?”', tip: 'Pausa. Deja que hable: su respuesta te dice qué objeción vendrá después.' },
      { h: '4. Puente', t: 'Con motivo: “O sea, que [su motivo, con sus palabras]. Lo entiendo perfectamente, hay muchos negocios que funcionan así. Lo que vemos con negocios como el vuestro es que, con una web sencilla, os encuentra más gente y os llaman y reservan más. Quien os busca en Google y no encuentra web se acaba yendo al de al lado. ¿Tiene sentido?”\nSin motivo: “Normal, seguro que tenéis bastante trabajo como para estar con eso. Lo que vemos es que, incluso con una web sencilla, os encuentra más gente y os llaman y reservan más. Quien os busca en Google y no encuentra web se acaba yendo al de al lado. ¿Tiene sentido?”' },
      { h: '5. El regalo y el permiso', t: '“Por eso te llamo: os hemos preparado ya una web con vuestros servicios, horarios y reseñas, para que la veáis sin ningún compromiso. ¿Te la paso por WhatsApp a este número y le echas un vistazo?”', tip: 'Si es un fijo: “¿A qué móvil te la mando para que la veas?”. Si aún no hay demo: “Si te parece, te la preparamos hoy mismo y te la mandamos.” Nunca digas que está hecha si no lo está.' },
      { h: '6. Que la vea ya', t: '“Te la acabo de mandar. ¿La puedes abrir mientras hablamos? Son 20 segundos.”', tip: 'Si está con un cliente: “Sin problema. ¿Te llamo en 10 minutos, cuando la hayas visto?” Cerrad la hora exacta.' },
      { h: '7. Su reacción', t: '“¿Qué te parece? … ¿Qué cambiarías para que sea 100 % vuestra?”', tip: 'Cada cambio que diga es una señal de compra. Apúntalo: va a la llamada de ajustes.' },
      { h: '8. Precio (claro, sin pedir perdón)', t: '“Te aviso: no somos lo más barato. Una web hecha a medida desde cero suele pasar de 2.000 €. La vuestra ya está hecha y se queda así, con los cambios que me has dicho, con vuestro dominio .es. Son 500 euros más IVA, en un solo pago. En cuanto entra, hacemos una llamada contigo, ajustamos lo que quieras y la publicamos ese mismo día. Después, 69 euros más IVA al mes con todo incluido: dominio, alojamiento y hasta 5 cambios al mes en lo que ya tiene la web, como precios, fotos u horarios. Y sin permanencia.”' },
      { h: '9. Pide la decisión y calla', t: '“¿La dejamos en marcha? Si lo cerramos hoy, el primer mes de cuota va de regalo. Te mando ahora el acuerdo y los datos de pago, y en cuanto entre hacemos la llamada y la publicamos ese mismo día.”', tip: 'No digas nada más hasta que conteste. Si dice que sí: “Buena decisión. En nada os estará encontrando gente nueva.” Si firma hoy: “Si lo dejáis firmado hoy, el primer mes corre de nuestra cuenta.” Es un regalo, nunca un descuento.' },
      { h: '9b. Tras el sí: la versión completa', t: '“Genial. Antes de mandarte el acuerdo, te enseño una cosa en 20 segundos. Esta es la versión completa: una página para cada servicio, páginas pensadas para que os encuentre la gente de [ciudad] y alrededores, y reservas directas desde la web. Son 1.000 € más IVA en lugar de 500, y la cuota es la misma. ¿Os quedáis con la sencilla o vais a por la completa?”', tip: 'Solo después del sí a la de 500. Una vez. Si dice que no: “Perfecto, la sencilla es ideal para empezar y se puede ampliar cuando queráis.” Ejemplo de varias páginas: growthapex.ai. Objetivo: 3 de cada 10. Si dice que no y luego elige el plan de 12 meses: “Y si dejáis pagados los 12 meses, os regalamos la versión completa y 3 meses más.”' },
      { h: '10. Despedida (sí o no)', t: '“Perfecto, [nombre]. ¿Te parece si de vez en cuando te escribimos por correo con novedades? … Genial, ¿a qué correo?”', tip: 'Si todavía no sabes su nombre, pregúntalo aquí: “¿Y tu nombre, perdona?”. Marca el permiso de correo solo si dice que sí.' },
    ],
  },
  {
    id: 'recepcion', title: 'Recepción o empleado', items: [
      { h: 'Primero, ¿con quién hablas?', t: '“Hola, buenos días, ¿hablo con [Negocio]? … Soy [tu nombre], de GrowthApex. ¿Con quién hablo?”', tip: 'Si es el dueño, sigue con la llamada en frío desde el paso 3. Si es un empleado, usa el guion de abajo.' },
      { h: 'Si es un empleado', t: '“Encantado, [nombre]. Os hemos preparado una web para [Negocio] y quería enseñársela a quien lleva el negocio. ¿Quién sería la mejor persona para verla? … ¿Y a qué hora es mejor pillarle?”' },
      { h: 'Despedida', t: '“Muchísimas gracias, [nombre], me has ayudado un montón.”', tip: 'Apunta su nombre, el del dueño y la mejor hora. La próxima llamada empieza saludándole por su nombre.' },
      { h: 'Dejar el enlace', t: '“¿Le puedo dejar el enlace por WhatsApp a este número para que lo vea el dueño?”' },
    ],
  },
  {
    id: 'demo', title: 'Llamada de demo agendada', items: [
      { h: '1. Apertura', t: '“Hola, [nombre], soy [tu nombre], de GrowthApex. Habíamos quedado a esta hora para ver la web que os hemos preparado. ¿Sigue siendo buen momento? Te enseño la web, me dices qué cambiarías y, si te encaja, te explico cómo la dejamos publicada hoy.”', tip: 'Es la llamada 2: solo existe si en la primera te dijeron “luego” o “mándamela”. Agéndala para hoy si se puede, mañana como mucho. Por Google Meet o videollamada de WhatsApp, compartiendo pantalla. Confirma la cita la tarde antes y la mañana del día.' },
      { h: '2. Que la abra', t: '“Te acabo de mandar el enlace por WhatsApp. Ábrelo y la vemos juntos, son dos minutos.”', tip: 'Enséñasela en tu pantalla y luego que la abra él en su móvil. Espera a que la tenga delante antes de seguir.' },
      { h: '3. El recorrido (tres cosas, no más)', t: '“Arriba tienes vuestro nombre y el botón para llamar o pedir cita. Si bajas, están vuestros servicios con precios. Y más abajo, vuestras reseñas de Google.”' },
      { h: '3b. Por qué la necesitan (dos datos)', t: '“Y una cosa: quien no os conoce os busca en Google, compara tres sitios en diez segundos y elige el que más confianza le da. Con esto, ese sois vosotros, y la web os atiende también a las once de la noche o mientras estáis con un cliente. Y ya está hecha, así que solo falta ponerla en marcha.”' },
      { h: '4. Su reacción', t: '“¿Qué te parece? ¿Qué cambiarías?”', tip: 'Calla y apunta cada cambio: va a la llamada de ajustes. Luego, pasos 8, 9 y 10 del guion de llamada.' },
      { h: 'Si no contesta a la hora (WhatsApp)', t: 'Te he llamado a las [hora] para ver la web. ¿Te viene mejor otro momento hoy?', copy: true },
    ],
  },
  {
    id: 'buzon', title: 'Buzón de voz y segunda llamada', items: [
      { h: 'Buzón (uno solo por negocio)', t: '“Hola, soy [tu nombre], de GrowthApex. Os hemos preparado una web para [Negocio] y quería enseñárosla. Os vuelvo a llamar [mañana por la mañana]. ¡Un saludo!”' },
      { h: 'A los 2 días', t: '“Hola, soy [tu nombre], de GrowthApex. Os dejé un mensaje sobre la web que os hemos preparado. ¿Te la paso por WhatsApp?”' },
    ],
  },
  {
    id: 'permiso', title: 'Sin un sí: pide permiso para el enlace', items: [
      { h: 'Liados o dicen que no', t: '“Sin problema. ¿Te puedo mandar al menos el enlace por WhatsApp para que la veas cuando tengas un rato?”', tip: 'En España no se manda WhatsApp ni correo comercial sin un sí en la llamada (LSSI). Nunca mandes el enlace sin ese sí.' },
    ],
  },
  {
    id: 'whatsapp', title: 'WhatsApps (solo con permiso)', items: [
      { h: 'Justo después del sí (menos de 2 min)', t: '¡Hola! Te escribimos de GrowthApex, de la llamada de hace un momento 🙂 Aquí tenéis la web que hemos preparado para [Negocio]: [enlace] Hay un vídeo de 20 segundos de cómo se ve en el móvil. ¿Qué os parece? Equipo GrowthApex', copy: true },
      { h: 'Vio la demo y no contesta · día 1 (primera hora)', t: '¡Buenos días, [nombre]! ¿Pudisteis echarle un vistazo a la web de [Negocio]? Si queréis cambiar algo, decídnoslo y lo ajustamos. Equipo GrowthApex', copy: true },
      { h: 'Día 2 (por la mañana, distinto al primero)', t: 'Hola, [nombre]. Os dejo otra vez la web de [Negocio] por si se perdió entre mensajes: [enlace] ¿Qué es lo que más os gusta y qué cambiaríais? Equipo GrowthApex', copy: true },
      { h: 'Día 3: le llamas', t: '“Hola, [nombre], soy [tu nombre], de GrowthApex. Te escribí sobre la web de [Negocio] y no supe nada. ¿Qué te pareció?”', tip: 'Si no contesta, pasa al ciclo de no contesta.' },
      { h: 'No coincidisteis', t: 'Hola, [nombre]. Teníamos pendiente ver la web de [Negocio] y no hemos coincidido. ¿Os viene mejor [opción 1] o [opción 2]? Son 5 minutos.', copy: true },
      { h: 'Seguimiento de decisión', t: 'Hola, [nombre]. Me comentaste que querías mirar [lo que dijo]. ¿Pudiste verlo, o necesitáis algo de nuestra parte para decidir?', copy: true },
    ],
  },
  {
    id: 'pruebas', title: 'Pruebas A/B (una cada vez)', items: [
      { h: 'Cómo va', t: '1. La apertura (desde el 28 de diciembre) → 2. Vídeo antes de la demo → 3. Tercer mensaje.', tip: 'Nunca dos a la vez. Cada una dura hasta tener 20 casos de cada opción, y Martin decide el viernes. No empieces la 2 ni la 3 hasta que él te avise.' },
      { h: 'Prueba 2: vídeo la tarde antes de la demo', t: '“Hola, [nombre], soy [tu nombre], de GrowthApex. Ya tengo aquí la web de [Negocio]. Mañana a las [hora] te la enseño. ¡Hasta mañana!”', tip: 'Vídeo tuyo de 10 segundos por WhatsApp, una demo sí y la siguiente no. Escribe “Vídeo sí” o “Vídeo no” en las notas. Si la demo es hoy, di “luego” en vez de “mañana”.' },
      { h: 'Prueba 3: vio la demo y no contesta (día 3)', t: 'Hola, [nombre], ¿te están llegando mis mensajes? Es por la web de [Negocio].', copy: true, tip: 'Un lead sí y el siguiente no, solo si aceptó el WhatsApp. Escribe “Mensaje 3” en las notas. Si contesta, llámale en menos de 1 minuto. Si no, le llamas por la tarde.' },
      { h: 'Mientras no tengamos casos de clientes', t: '“Hola, [nombre]. Le hemos puesto vuestras últimas fotos a la web que os preparamos. ¿La abres un momento y me dices qué te parece?”', tip: 'Para la llamada del día 30. No digas “nuestros clientes consiguen…” sin un caso real, y di esto solo si el cambio está hecho de verdad.' },
    ],
  },
  {
    id: 'correos', title: 'Correos de seguimiento (solo con consentimiento)', items: [
      { h: 'Día 7 · “La web de [Negocio] sigue aquí”', t: 'Dos líneas: el enlace, el vídeo y “si queréis cambiar algo, respondednos a este correo”.' },
      { h: 'Día 14 · “Lo que ve un cliente nuevo”', t: 'Una línea sobre cómo decide en segundos alguien que no les conoce (reseñas, fotos, botón de WhatsApp) y el enlace.' },
      { h: 'Día 30 · llamada tras un “no, gracias”', t: 'Cuéntale lo que están consiguiendo nuestros clientes con su web: llamadas, reservas o clientes nuevos de un negocio parecido al suyo.', tip: 'Solo casos reales que te pase Martin, nunca cifras inventadas. Si aún no hay ninguno, usa “Mientras no tengamos casos de clientes” (Pruebas A/B).' },
      { h: 'Día 30 · “¿La dejamos lista?”', t: '“Si os encaja, en 48 horas está publicada.” Y el enlace.', tip: 'Cada correo acaba con una línea para dejar de recibirlos.' },
    ],
  },
  {
    id: 'porque', title: 'Por qué necesitan una web (aunque crean que no)', items: [
      { h: 'Los clientes nuevos no te conocen', t: '“Instagram está genial para quien ya os sigue. Pero alguien nuevo busca en Google, compara tres sitios en diez segundos y elige el que más confianza le da.”' },
      { h: 'Sin web, pierdes a los que comparan', t: '“Quien compara y ve a otro con web y a vosotros sin ella, llama al otro. Ni siquiera os enteráis de que lo habéis perdido.”' },
      { h: 'La web trabaja cuando tú no', t: '“A las once de la noche, un domingo o mientras estás con un cliente, la web responde por ti: precios, horarios, dónde estáis y un botón para reservar por WhatsApp.”' },
      { h: 'Menos llamadas para preguntar', t: '“Menos ‘¿cuánto cuesta un corte?’ y más llamadas de gente que ya ha decidido venir.”' },
      { h: 'Tus reseñas se ven', t: '“Tenéis [reseñas] reseñas con un [nota]. Eso vale oro, pero solo si quien os busca lo ve antes de elegir.”' },
      { h: 'Lo tuyo es tuyo', t: '“Booksy, Treatwell o Instagram no son vuestros: pueden cambiar las normas, cobraros más o cerraros la cuenta. Vuestro dominio es vuestro.”' },
    ],
  },
  {
    id: 'objeciones', title: 'Objeciones', items: [
      { h: 'Los cuatro movimientos', t: 'Dar la razón → preguntar qué hay detrás → responder en una o dos frases → volver a pedir el siguiente paso. Nunca discutas, nunca hagas descuentos, y no trates la misma objeción más de dos veces.' },
      { h: '“Estamos muy liados”', t: '“Lo entiendo, por eso solo te pido 20 segundos. La web ya está hecha, solo tienes que mirarla. ¿Le echas un vistazo?”' },
      { h: '“No la necesitamos, vamos llenos”', t: '“Genial, entonces más clientes no es la prioridad. La web es para que quien os busque vea vuestros servicios, horarios y reseñas sin tener que llamaros para preguntar. ¿Te importa verla? Son 20 segundos.”' },
      { h: '“Con Instagram nos basta”', t: '“Instagram está genial para quien ya os sigue. La web es para quien no os conoce y os busca en Google. Le hemos puesto vuestras reseñas y un botón de WhatsApp. ¿La ves?”' },
      { h: '“No sé si la usaría”', t: '“La web no es para vosotros, es para vuestros clientes: para que os encuentren y os reserven más fácil. Vosotros no tenéis que tocarla.”' },
      { h: '“Mándame información”', t: '“Te mando algo mejor: la web ya hecha para [Negocio]. Y dime, ¿qué información extra te haría sentir cómodo para seguir adelante?”', tip: 'Respóndele en la llamada y haz todo lo posible por que la vea contigo en ese momento: “¿La abrimos ahora juntos? Son 20 segundos.”' },
      { h: '“¿Cuánto cuesta?” (al principio)', t: '“Buena pregunta. 500 € más IVA de alta y 69 € más IVA al mes con todo incluido. Pero primero mírala, que si no te gusta no hay nada de qué hablar. ¿Te la paso?”' },
      { h: '“Es caro”', t: '“Entiendo. ¿Caro comparado con qué?” Luego haz la cuenta con su negocio: cuánto deja un cliente y cada cuánto vuelve. Barbería: un fijo deja unos 15 € cada 3 o 4 semanas, unos 200 € al año. “Con que la web os traiga un cliente fijo nuevo al mes, el primer año ya está pagada, y a partir de ahí todo es ganancia.”', tip: 'En un oficio, un solo trabajo ya paga varios meses. Nunca bajes el precio. Si necesita menos, ofrece la de una página.' },
      { h: '“No quiero permanencias”', t: '“Ninguna. La cuota se cancela cuando quieras. Lo único que no se devuelve es el alta, porque es el trabajo de hacer la web.”' },
      { h: '“Ya tenemos a alguien”', t: '“Perfecto. ¿Os están haciendo la web ahora, o llevan más bien las redes? Si la web ya está en marcha, no me meto.”' },
      { h: '“Mi sobrino me la hace”', t: '“Genial. ¿Y para cuándo la tendríais? … La nuestra ya está hecha: la puedes ver ahora mismo y estaría publicada hoy, con dominio, mantenimiento y cambios incluidos, sin tener que perseguir a nadie. Échale un vistazo y comparas tú.”' },
      { h: '“Lo tengo que pensar”', t: '“Claro. Mejor piénsalo ahora conmigo, que estoy aquí para resolverte cualquier duda. ¿Qué te hace dudar más: que os vaya a funcionar o el precio?”\nSi es que funcione: lo que consiguen los negocios con web (llamadas, reservas, clientes nuevos; casos reales de Martin).\nSi es el precio: “Si tienes claro que os va a funcionar, piensa en lo que os va a traer. Con [la cuenta del “Es caro”], el precio se justifica solo, ¿no crees?”', tip: 'Que llegue él a la conclusión y vuelve a pedir la decisión. Nunca le dejes irse a pensarlo. Solo si insiste mucho y se nota incómodo, agenda la llamada de demo con día y hora.' },
      { h: '“Lo tengo que hablar con mi socio”', t: '“Normal. ¿Qué crees que le va a preocupar a él? … ¿Y si le reenvías el vídeo y hablamos los tres mañana a las [hora]?”' },
      { h: '“No me fío de estas cosas”', t: '“Te entiendo, hay mucho cuento. Por eso ya la has visto antes de pagar nada: no compras una promesa, compras esta web. Y los cambios los hacemos contigo en una llamada, en directo, y ese mismo día está publicada.”' },
      { h: '“¿Por qué tengo que pagar todo antes?”', t: '“Es justo al revés que con otras agencias: tú ya has visto tu web hecha antes de pagar nada. El pago es para publicarla con tu dominio y tus cambios, y ese mismo día está en marcha.”' },
      { h: '“¿Puedo hablar con algún cliente vuestro?”', t: '“Claro, lo entiendo. Para ayudarte mejor: ¿qué es lo que más te hace dudar, el resultado, los plazos o el trato después?”', tip: 'Resuelve eso. Nunca inventes clientes ni referencias: si te piden un contacto, se lo pides a Martin.' },
      { h: '“Ya tengo web”', t: '“Perfecto. ¿Os llegan clientes por ella? Si quieres te enseño la nuestra al lado de la tuya y decides tú.”' },
      { h: '“No me interesa”', t: '“Sin problema. Antes de colgar, ¿es por el momento, por la web en sí, o porque no es prioridad?”', tip: 'Apunta el motivo. Si repite el no, das las gracias y despides.' },
      { h: '“No me llaméis más”', t: '“Perfecto, lo apunto ahora mismo. Disculpa la molestia y que vaya muy bien.”', tip: 'Sin tratar la objeción. Marca “No me llaméis más” en la app antes de la siguiente llamada.' },
    ],
  },
  {
    id: 'fecha', title: 'La fecha límite y el precio sin descuentos', items: [
      { h: 'Si le gusta pero lo tiene que pensar', t: '“Totalmente lógico. Las demos las tenemos publicadas 7 días y luego las retiramos. Te la dejo hasta el [día] por si se la quieres enseñar a tu socio.”' },
      { h: 'Si preguntan por qué se retiran', t: '“Porque no dejamos webs con el nombre de un negocio publicadas sin su permiso. Si no la queréis, la quitamos.”' },
      { h: 'En vez de bajar el precio', t: 'Reduce lo que prometes: “Si prefieres algo más sencillo, la de una página es la de 500 €.”\nCompáralo con un cliente: “¿Cuánto os deja un cliente nuevo? Con uno al mes ya está pagada.”\nTraduce la cuota: “69 € al mes son poco más de 2 € al día por estar en Google con vuestras reseñas.”\nPrepara antes del número: “Te aviso: no somos lo más barato…”' },
    ],
  },
  {
    id: 'cobro', title: 'Cierre, cobro y datos de factura', items: [
      { h: 'Tras un sí (WhatsApp)', t: 'Genial, [nombre]. Resumen: [alcance], 500 € + IVA de alta en un solo pago y 69 € + IVA al mes con todo incluido (hasta 5 cambios al mes), sin permanencia. Os mandamos el acuerdo para firmar. En cuanto esté firmado y entre el pago, hacemos una llamada corta para dejarla a vuestro gusto y la publicamos ese mismo día.', copy: true },
      { h: 'Datos de pago', t: 'Titular: Global Sport Brands, S.L. (GrowthApex)\nIBAN: ES78 0049 6761 5422 1008 3317\nBanco: Banco Santander\nConcepto: [Negocio] Web — Alta', copy: true, tip: 'Comprueba con Martin que el dinero ha entrado, no solo que “lo han mandado”.' },
      { h: 'Datos para la factura (los pide la app al cerrar)', t: 'Razón social o nombre · NIF, CIF o DNI · dirección fiscal completa · correo para facturas · teléfono y persona de contacto · lo contratado · dominio que quieren.' },
    ],
  },
  {
    id: 'fulfillment', title: 'Mensajes después de la firma', items: [
      { h: 'Pago recibido', t: 'Pago recibido, ¡gracias! ¿Os viene bien hacer ahora la llamada para dejar la web a vuestro gusto? Son 15–20 minutos. Tened a mano el logo, fotos y los precios actualizados. No pongáis contraseñas; los accesos los coordinamos aparte.', copy: true },
      { h: 'Llamada de ajustes', t: '“Te enseño la web, me dices qué cambiamos, lo dejamos hecho y hoy mismo está publicada.” Repasadla en su móvil sección por sección y pregunta: “¿Qué es lo que más os preguntan los clientes por teléfono?”' },
      { h: 'Web publicada', t: 'Web publicada: [enlace]. Gracias por confiar en nosotros. Cualquier cambio de precios, fotos u horarios, nos mandáis un WhatsApp (tenéis hasta 5 al mes incluidos). Os escribimos dentro de una semana para ver que está funcionando como queremos.', copy: true },
      { h: 'Día 7', t: 'Hola, [nombre]. La web ya lleva una semana. ¿Cómo están entrando las llamadas y las reservas? Si estáis contentos, nos ayudaría muchísimo una reseña en Google: [enlace]. Y si conocéis a algún negocio que necesite una web, por cada uno que se dé de alta os regalamos un mes.', copy: true },
      { h: 'Día 30 (llamada)', t: '“¿Cómo está yendo la web? ¿Qué es lo que más os cuesta ahora mismo?” Apunta la respuesta.' },
      { h: 'Aparecer más arriba en Google: la prueba', t: '“Haz una cosa: abre una pestaña de incógnito en el móvil y busca ‘[servicio] en [ciudad]’, como lo haría un cliente nuevo. ¿En qué posición salís?” … “Eso es lo que ve alguien que no os conoce. Lo que hacemos es que salgáis ahí arriba.”', tip: 'Desde el día 30, nunca en la primera llamada. Si no puede hacerlo ahora, haz tú la búsqueda, grábala y mándale el vídeo. Apunta esas búsquedas (hasta tres): son las de la garantía.' },
      { h: 'Aparecer más arriba en Google: la oferta', t: '“Ahora que la web está funcionando, el siguiente paso es que os encuentre más gente. Son 150 € de alta y 89 € al mes, y si a los 4 meses no estáis mejor, os devolvemos lo que hayáis pagado de cuota.”\nComparado: “Las agencias que publican su precio piden de media unos 350 € al mes por esto, y muchas te atan 12 meses. Nosotros son 89 €, sin permanencia, y no conocemos a nadie más que te devuelva el dinero si no funciona.”', tip: 'Nunca digas “SEO”, “salir el primero” ni posiciones, y no nombres agencias. Si dice que sí, se cobra igual que la web y avisas a Martin para el anexo. Te llevas el 20 % del alta (30 €), no de la cuota.' },
    ],
  },
  {
    id: 'faq', title: 'Lo que preguntan los clientes', items: [
      { h: '“¿De dónde habéis sacado mis datos?”', t: '“De vuestra ficha pública de Google: nombre, servicios, horarios y reseñas. Nada más.”' },
      { h: '“¿Y si no me gusta?”', t: '“Entonces no pasa nada: la ves antes de pagar nada. Si no os convence, no la contratáis.”' },
      { h: '“¿Cuánto tardáis?”', t: '“En cuanto entra el pago hacemos una llamada para dejarla a vuestro gusto y normalmente queda publicada ese mismo día. Como mucho, 48 horas.”' },
      { h: '“¿Puedo cambiar cosas luego?”', t: '“Sí. Con la cuota tenéis hasta 5 cambios al mes en lo que ya tiene la web: precios, fotos, horarios, servicios o textos. Nos mandáis un WhatsApp y en 48 horas está. Si queréis algo nuevo, como otra página o reservas, os lo presupuestamos.”' },
      { h: '“¿El dominio es mío?”', t: '“Sí. Lo registramos a vuestro nombre y nosotros lo gestionamos. Si algún día os vais, os damos el código para llevároslo.”' },
      { h: '“¿Puedo darme de baja?”', t: '“Cuando quieras, la cuota no tiene permanencia. Lo único que no se devuelve es el alta.”' },
      { h: '“¿El precio lleva IVA?”', t: '“No, el IVA va aparte: 500 € más IVA de alta y 69 € más IVA al mes.”' },
      { h: '“¿Sale en Google?”', t: '“Está preparada para que Google la encuentre y la enlazamos a vuestra ficha. No prometemos posiciones. Si queréis aparecer más arriba, tenemos un servicio aparte de posicionamiento local.”' },
      { h: '“¿Sois una empresa de verdad?”', t: '“Sí, somos GrowthApex, una agencia española con sede en Alicante. Podéis ver nuestro trabajo en growthapex.ai.”' },
    ],
  },
  {
    id: 'martin', title: 'Cuándo avisar a Martin', items: [
      { h: 'Avisa (botón “Avisar a Martin” en el lead)', t: 'Tienda online, reservas, varios locales o algo a medida · piden descuento o condiciones especiales · llamadas perdidas, plantones o problemas con la recepción · cualquier tema legal (contrato, facturas, datos) · una queja sobre una llamada o una demo.', tip: 'Mantén al cliente caliente: “Lo consulto y te digo hoy mismo.”' },
    ],
  },
  {
    id: 'chuleta', title: 'Chuleta', items: [
      { h: 'Oferta', t: '500 € una página o ~1.000 € varias, más IVA, todo al firmar; publicada el mismo día del pago (48 h como mucho); 69 € + IVA al mes todo incluido con hasta 5 cambios al mes, sin permanencia; primer mes de regalo si firman hoy.' },
      { h: 'Embudo España', t: 'Llamada → WhatsApp tras el sí → que la abra ya → precio → pedir → contrato y pago el mismo día → llamada de ajustes → publicada.' },
      { h: 'Siempre', t: 'Tu nombre y GrowthApex, y al grano con el regalo · siguiente paso con fecha · nunca dejar que se vayan a pensarlo · responder en menos de 1 minuto.' },
      { h: 'Nunca', t: 'Descuentos · prometer resultados o posiciones en Google · usar el nombre de Martin · correos o WhatsApps sin permiso en España.' },
      { h: 'Horarios', t: 'Peluquerías: 10:00–12:30 o primera hora de la tarde · muchas cierran los lunes: ese día, oficios · nada de 14:00 a 16:30 · nunca antes de las 9:00 ni después de las 21:00 · hasta el 5 de enero, oficios (las peluquerías están a tope).' },
    ],
  },
  {
    id: 'ukus', title: 'Reino Unido y EE. UU. (en inglés)', items: [
      { h: 'Antes de llamar', t: 'Primero va el correo con la demo (día 0). Llamas el día 1 o 2. Busca el nombre del dueño antes de marcar y habla despacio y tranquilo.', tip: 'Método del correo previo: nunca abras con “am I speaking with the owner?”.' },
      { h: '1. Opening (just the name)', t: '“Hey [Nombre del dueño].”', tip: 'Y esperas. Suele contestar “Who’s this?”.' },
      { h: '2. Mention the email, then shut up', t: '“[Nombre del dueño], it’s [tu nombre] from GrowthApex. I sent you an email yesterday or the day before, just calling to see if you got a chance to take a look at it.”', tip: 'Calla y deja que conteste.' },
      { h: '3a. Hasn’t seen it', t: '“Oh, no worries. I hate calling out of the blue, that’s why I sent the email first. I just didn’t see a website on your Google listing, so we went ahead and built you one. Have you got 20 seconds to open it on your phone while we talk? I’ll text you the link right now.”' },
      { h: '3b. Has seen it', t: '“Great, what did you think? What would you change to make it 100% yours?”' },
      { h: 'If they push back on the call', t: '“Totally fair, you’re free to hang up or tell me not to call again and I’ll note it. But it’s 30 seconds: we’ve already built you a website you can see for free. Can I show you?”' },
      { h: 'Price', t: '“So it stays like this with the changes you mentioned, on your own domain. It’s [1,000] one-off to set up, paid when you sign. Once it’s in, we hop on a quick call, make your changes and it goes live that same day. Then [69] a month covers hosting, the domain and up to 5 small changes a month. Cancel anytime. Want us to get it live?”', tip: 'UK/US: precios en £/$, sin IVA.' },
      { h: 'They replied to the email', t: '“Hey [Nombre del dueño], it’s [tu nombre] from GrowthApex, you just replied about the website, perfect timing. Have you got it open?”', tip: 'Llama en menos de 1 minuto desde que contestan.' },
      { h: 'Follow-ups', t: 'Correos los días 3, 7, 14, 30, 60 y 90, y una llamada el día 30. Cada correo con su línea para darse de baja.' },
    ],
  },
];

window.OBJECTIONS = ['Estamos muy liados', 'No la necesitamos, vamos llenos', 'Con Instagram nos basta', 'No sé si la usaría', 'Mándame información',
  'Es caro', 'No quiero permanencias', 'Ya tenemos a alguien', 'Mi sobrino me la hace', 'Lo tengo que pensar', 'Lo tengo que hablar con mi socio',
  'No me fío de estas cosas', '¿Por qué tengo que pagar todo antes?', '¿Puedo hablar con algún cliente vuestro?', 'Ya tengo web', 'No me interesa'];
