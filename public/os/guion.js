// Guiones y chuleta, sacados del Manual de ventas GrowthApex (versión en español).
// Lo que va entre [corchetes] se rellena con el lead abierto en "Hoy".
window.GUION = [
  {
    id: 'frio', title: 'Llamada en frío (España)', items: [
      { h: '1. Apertura', t: '“Hola, buenos días, ¿[Nombre del dueño]?”', tip: 'Busca el nombre antes de marcar: respuestas a reseñas de Google, Instagram o el CRM. Nunca abras con “¿hablo con el dueño?”. Sin nombre: “Hola, buenos días, ¿hablo con [Negocio]? … ¿Con quién hablo?”. Tono tranquilo, despacio, como quien llama a un conocido.' },
      { h: '2. Quién eres y la frase de baja (siempre)', t: '“Soy [tu nombre], de GrowthApex, una agencia de aquí, de Alicante. Es una llamada comercial y muy rápida: si prefieres que no te volvamos a llamar, me lo dices y lo apunto. ¿Me das 20 segundos y te cuento por qué te llamo?”' },
      { h: '3. El detalle, y te callas', t: '“He visto que [Negocio] tiene [reseñas] reseñas con un [nota] en Google, pero no tenéis web propia. ¿Hay algún motivo en concreto?”', tip: 'Pausa. Deja que hable: su respuesta te dice qué objeción vendrá después.' },
      { h: '4. Puente', t: 'Con motivo: “Sí, lo entiendo perfectamente, hay muchos negocios que funcionan así. Lo que vemos con negocios como el vuestro es que, con una web sencilla, os encuentra más gente y os llaman y reservan más.”\nSin motivo: “Normal, seguro que tenéis bastante trabajo como para estar con eso. Lo que vemos es que, incluso con una web sencilla, os encuentra más gente y os llaman y reservan más.”' },
      { h: '5. El regalo y el permiso', t: '“Por eso te llamo: os hemos preparado ya una web con vuestros servicios, horarios y reseñas, para que la veáis sin ningún compromiso. ¿Te la paso por WhatsApp a este número y le echas un vistazo?”', tip: 'Si es un fijo: “¿A qué móvil te la mando para que la veas?”. Si aún no hay demo: “Si te parece, te la preparamos hoy mismo y te la mandamos.” Nunca digas que está hecha si no lo está.' },
      { h: '6. Que la vea ya', t: '“Te la acabo de mandar. ¿La puedes abrir mientras hablamos? Son 20 segundos.”', tip: 'Si está con un cliente: “Sin problema. ¿Te llamo en 10 minutos, cuando la hayas visto?” Cerrad la hora exacta.' },
      { h: '7. Su reacción', t: '“¿Qué te parece? … ¿Qué cambiarías para que sea 100 % vuestra?”', tip: 'Cada cambio que diga es una señal de compra. Apúntalo: va al onboarding.' },
      { h: '8. Precio (claro, sin pedir perdón)', t: '“Te lo digo claro: la web se queda así, con los cambios que me has dicho, con vuestro dominio .es y publicada en 48 horas. Son 500 euros más IVA de alta, la mitad ahora y la otra mitad cuando la apruebes, y 69 euros más IVA al mes con todo incluido: dominio, alojamiento y cualquier cambio pequeño. Y sin permanencia.”' },
      { h: '9. Pide la decisión y calla', t: '“¿La dejamos en marcha? Te mando ahora el acuerdo y el enlace para la primera mitad, y en 48 horas la tenéis publicada.”', tip: 'No digas nada más hasta que conteste. Si firma hoy: “Si lo dejáis firmado hoy, el primer mes corre de nuestra cuenta.” Es un regalo, nunca un descuento.' },
      { h: '9b. Tras el sí: la versión completa', t: '“Genial. Antes de mandarte el acuerdo, te enseño una cosa en 20 segundos. Esta es la versión completa: una página para cada servicio, páginas pensadas para que os encuentre la gente de [ciudad] y alrededores, y reservas directas desde la web. Son 1.000 € más IVA en lugar de 500, y la cuota es la misma. ¿Os quedáis con la sencilla o vais a por la completa?”', tip: 'Solo después del sí a la de 500. Una vez. Si dice que no: “Perfecto, la sencilla es ideal para empezar y se puede ampliar cuando queráis.” Ejemplo de varias páginas: growthapex.ai. Objetivo: 3 de cada 10.' },
      { h: '10. Despedida (sí o no)', t: '“Perfecto. ¿Y tu nombre, perdona? … Encantado, [nombre]. ¿Te parece si de vez en cuando te escribimos por correo con novedades? … Genial, ¿a qué correo?”', tip: 'Marca el permiso de correo solo si dice que sí.' },
    ],
  },
  {
    id: 'recepcion', title: 'Recepción o empleado', items: [
      { h: 'Guion', t: '“Hola, buenos días. Soy [tu nombre], de GrowthApex, una agencia de aquí, de Alicante. Es una llamada comercial: os hemos preparado una web para [Negocio] y quería enseñársela a quien lleva el negocio. Perdona, ¿cómo te llamas? … Encantado, [nombre]. ¿Quién sería la mejor persona para verla? … ¿Y a qué hora es mejor pillarle?”' },
      { h: 'Despedida', t: '“Muchísimas gracias, [nombre], me has ayudado un montón.”', tip: 'Apunta su nombre, el del dueño y la mejor hora. La próxima llamada empieza saludándole por su nombre.' },
      { h: 'Dejar el enlace', t: '“¿Le puedo dejar el enlace por WhatsApp a este número para que lo vea el dueño?”' },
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
      { h: 'Seguimiento a las 48 h', t: 'Hola, ¿pudisteis ver la web de [Negocio]? Si queréis cambiar algo, decídnoslo y lo ajustamos. Equipo GrowthApex', copy: true },
      { h: 'No coincidisteis', t: 'Hola, [nombre]. Teníamos pendiente ver la web de [Negocio] y no hemos coincidido. ¿Os viene mejor [opción 1] o [opción 2]? Son 5 minutos.', copy: true },
      { h: 'Seguimiento de decisión', t: 'Hola, [nombre]. Me comentaste que querías mirar [lo que dijo]. ¿Pudiste verlo, o necesitáis algo de nuestra parte para decidir?', copy: true },
    ],
  },
  {
    id: 'correos', title: 'Correos de seguimiento (solo con consentimiento)', items: [
      { h: 'Día 7 · “La web de [Negocio] sigue aquí”', t: 'Dos líneas: el enlace, el vídeo y “si queréis cambiar algo, respondednos a este correo”.' },
      { h: 'Día 14 · “Lo que ve un cliente nuevo”', t: 'Una línea sobre cómo decide en segundos alguien que no les conoce (reseñas, fotos, botón de WhatsApp) y el enlace.' },
      { h: 'Día 30 · “¿La dejamos lista?”', t: '“Si os encaja, en 48 horas está publicada.” Y el enlace.', tip: 'Cada correo acaba con una línea para dejar de recibirlos.' },
    ],
  },
  {
    id: 'objeciones', title: 'Objeciones', items: [
      { h: 'Los cuatro movimientos', t: 'Dar la razón → preguntar qué hay detrás → responder en una o dos frases → volver a pedir el siguiente paso. Nunca discutas, nunca hagas descuentos, y no trates la misma objeción más de dos veces.' },
      { h: '“Estamos muy liados”', t: '“Lo entiendo. Por eso la hemos hecho ya nosotros. Lo único que os toca es un formulario de 30 minutos como mucho, y del resto nos encargamos. ¿Le echas un vistazo en 20 segundos?”' },
      { h: '“No la necesitamos, vamos llenos”', t: '“Genial, entonces más clientes no es la prioridad. La web es para que quien os busque vea vuestros servicios, horarios y reseñas sin tener que llamaros para preguntar. ¿Te importa verla? Son 20 segundos.”' },
      { h: '“Con Instagram nos basta”', t: '“Instagram está genial para quien ya os sigue. La web es para quien no os conoce y os busca en Google. Le hemos puesto vuestras reseñas y un botón de WhatsApp. ¿La ves?”' },
      { h: '“No sé si la usaría”', t: '“La web no es para vosotros, es para vuestros clientes: para que os encuentren y os reserven más fácil. Vosotros no tenéis que tocarla.”' },
      { h: '“Mándame información”', t: '“Te mando algo mejor: la web ya hecha para [Negocio]. ¿Te la paso por WhatsApp a este número?”' },
      { h: '“¿Cuánto cuesta?” (al principio)', t: '“Buena pregunta. 500 € más IVA de alta y 69 € más IVA al mes con todo incluido. Pero primero mírala, que si no te gusta no hay nada de qué hablar. ¿Te la paso?”' },
      { h: '“Es caro”', t: '“Entiendo. ¿Caro comparado con qué? … Piénsalo así: con que entre un cliente nuevo al mes que os encuentra por la web, se paga sola.”', tip: 'Nunca bajes el precio. Si necesita menos, ofrece la de una página.' },
      { h: '“No quiero permanencias”', t: '“Ninguna. La cuota se cancela cuando quieras. Lo único que no se devuelve es el alta, porque es el trabajo de hacer la web.”' },
      { h: '“Ya tenemos a alguien”', t: '“Perfecto. ¿Os están haciendo la web ahora, o llevan más bien las redes? Si la web ya está en marcha, no me meto.”' },
      { h: '“Mi sobrino me la hace”', t: '“¡Genial! Si os la hace él, perfecto. Esta ya está hecha y en 48 horas estaría publicada, por si os sirve de referencia. ¿La veis?”' },
      { h: '“Lo tengo que pensar”', t: '“Claro. ¿Qué es lo que te hace dudar: el diseño, el precio, lo que incluye o si os va a servir?”', tip: 'Responde a eso y fija una hora para volver a llamar.' },
      { h: '“Lo tengo que hablar con mi socio”', t: '“Normal. ¿Qué crees que le va a preocupar a él? … ¿Y si le reenvías el vídeo y hablamos los tres mañana a las [hora]?”' },
      { h: '“No me fío de estas cosas”', t: '“Te entiendo, hay mucho cuento. Por eso la ves primero, pagas la mitad para empezar y la otra mitad solo cuando la apruebes.”' },
      { h: '“No me interesa”', t: '“Sin problema. Antes de colgar, ¿es por el momento, por la web en sí, o porque no es prioridad?”', tip: 'Apunta el motivo. Si repite el no, das las gracias y despides.' },
      { h: '“No me llaméis más”', t: '“Perfecto, lo apunto ahora mismo. Disculpa la molestia y que vaya muy bien.”', tip: 'Sin tratar la objeción. Marca “No me llaméis más” en la app antes de la siguiente llamada.' },
    ],
  },
  {
    id: 'fecha', title: 'La fecha límite y el precio sin descuentos', items: [
      { h: 'Si le gusta pero lo tiene que pensar', t: '“Totalmente lógico. Las demos las tenemos publicadas 7 días y luego las retiramos. Te la dejo hasta el [día] por si se la quieres enseñar a tu socio.”' },
      { h: 'Si preguntan por qué se retiran', t: '“Porque no dejamos webs con el nombre de un negocio publicadas sin su permiso. Si no la queréis, la quitamos.”' },
      { h: 'En vez de bajar el precio', t: 'Reduce lo que prometes: “Si prefieres algo más sencillo, la de una página es la de 500 €.”\nCompáralo con un cliente: “¿Cuánto os deja un cliente nuevo? Con uno al mes ya está pagada.”\nTraduce la cuota: “69 € al mes son poco más de 2 € al día por estar en Google con vuestras reseñas.”\nPrepara antes del número: “Te lo digo claro…”' },
    ],
  },
  {
    id: 'cobro', title: 'Cierre, cobro y datos de factura', items: [
      { h: 'Tras un sí (WhatsApp)', t: 'Genial, [nombre]. Resumen: [alcance], publicada en 48 h desde que tengamos el formulario, 500 € + IVA de alta (la mitad ahora y la mitad al aprobarla) y 69 € + IVA al mes con todo incluido, sin permanencia. Os mandamos el acuerdo para firmar. En cuanto esté firmado y recibido el primer pago, os mandamos el formulario y empezamos.', copy: true },
      { h: 'Datos de pago', t: 'Titular: Global Sport Brands, S.L. (GrowthApex)\nIBAN: ES15 3029 7250 5017 6000 0301\nBanco: Caixa Petrer\nConcepto: [Negocio] Web — Primer pago', copy: true, tip: 'Comprueba con Martin que el dinero ha entrado, no solo que “lo han mandado”.' },
      { h: 'Datos para la factura (los pide la app al cerrar)', t: 'Razón social o nombre · NIF, CIF o DNI · dirección fiscal completa · correo para facturas · teléfono y persona de contacto · lo contratado · dominio que quieren.' },
    ],
  },
  {
    id: 'fulfillment', title: 'Mensajes después de la firma', items: [
      { h: 'Primer pago recibido', t: 'Primer pago recibido ✅ Aquí tenéis el formulario: [enlace]. En cuanto lo tengáis relleno, empieza el plazo de 48 horas. No pongáis contraseñas; los accesos los coordinamos aparte.', copy: true },
      { h: 'Enlace de revisión', t: 'Primera versión lista: [enlace]. Míradla en el móvil y en el ordenador y mandadnos una sola lista con todos los cambios antes de [fecha]. Incluye una ronda de revisión.', copy: true },
      { h: 'Aprobación y segundo pago', t: 'Cambios hechos ✅ En cuanto nos confirméis que está aprobada y entre el segundo pago ([importe]), la publicamos en vuestro dominio.', copy: true },
      { h: 'Web publicada', t: 'Web publicada ✅ [enlace]. Gracias por confiar en GrowthApex. Os escribimos dentro de una semana para ver que está funcionando como queremos.', copy: true },
      { h: 'Día 7', t: 'Hola, [nombre]. La web ya lleva una semana. ¿Cómo están entrando las llamadas y las reservas? Si estáis contentos, nos ayudaría muchísimo una reseña en Google: [enlace]. Y si conocéis a algún negocio que necesite una web, por cada uno que se dé de alta os regalamos un mes.', copy: true },
      { h: 'Día 30 (llamada)', t: '“¿Cómo está yendo la web? ¿Qué es lo que más os cuesta ahora mismo?” Apunta la respuesta.' },
    ],
  },
  {
    id: 'faq', title: 'Lo que preguntan los clientes', items: [
      { h: '“¿De dónde habéis sacado mis datos?”', t: '“De vuestra ficha pública de Google: nombre, servicios, horarios y reseñas. Nada más.”' },
      { h: '“¿Y si no me gusta?”', t: '“Entonces no pasa nada. La ves primero, y la segunda mitad solo se paga cuando la apruebas.”' },
      { h: '“¿Cuánto tardáis?”', t: '“48 horas desde que tenemos vuestro formulario y el primer pago.”' },
      { h: '“¿Puedo cambiar cosas luego?”', t: '“Sí. Los cambios pequeños (precios, horarios, fotos) van incluidos en la cuota. Nos mandáis un WhatsApp.”' },
      { h: '“¿El dominio es mío?”', t: '“Sí. Lo registramos a vuestro nombre y nosotros lo gestionamos. Si algún día os vais, os damos el código para llevároslo.”' },
      { h: '“¿Puedo darme de baja?”', t: '“Cuando quieras, la cuota no tiene permanencia. Lo único que no se devuelve es el alta.”' },
      { h: '“¿El precio lleva IVA?”', t: '“No, el IVA va aparte: 500 € más IVA de alta y 69 € más IVA al mes.”' },
      { h: '“¿Sale en Google?”', t: '“Está preparada para que Google la encuentre y la enlazamos a vuestra ficha. No prometemos posiciones.”' },
      { h: '“¿Sois una empresa de verdad?”', t: '“Sí, somos GrowthApex, una agencia de Alicante. Podéis ver nuestro trabajo en growthapex.ai.”' },
    ],
  },
  {
    id: 'martin', title: 'Cuándo avisar a Martin', items: [
      { h: 'Avisa (botón “Avisar a Martin” en el lead)', t: 'Tienda online, reservas, varios locales o algo a medida · piden descuento o condiciones especiales · llamadas perdidas, plantones o problemas con la recepción · cualquier tema legal (contrato, facturas, datos) · una queja sobre una llamada o una demo.', tip: 'Mantén al cliente caliente: “Lo consulto y te digo hoy mismo.”' },
    ],
  },
  {
    id: 'chuleta', title: 'Chuleta', items: [
      { h: 'Oferta', t: 'Web en 48 h; 500 € una página o ~1.000 € varias, más IVA, 50/50; 69 € + IVA al mes todo incluido, sin permanencia; primer mes de regalo si firman hoy.' },
      { h: 'Embudo España', t: 'Llamada → WhatsApp tras el sí → que la abra ya → precio → pedir → contrato el mismo día.' },
      { h: 'Siempre', t: 'Tu nombre, GrowthApex, llamada comercial y frase de baja · siguiente paso con fecha · responder en menos de 5 minutos.' },
      { h: 'Nunca', t: 'Descuentos · prometer resultados o posiciones en Google · usar el nombre de Martin · correos o WhatsApps sin permiso en España.' },
      { h: 'Horarios', t: 'Peluquerías: 10:00–12:30 o primera hora de la tarde · muchas cierran los lunes: ese día, oficios · nada de 14:00 a 16:30 · nunca antes de las 9:00 ni después de las 21:00 · hasta el 5 de enero, oficios (las peluquerías están a tope).' },
    ],
  },
  {
    id: 'ukus', title: 'Reino Unido y EE. UU. (en inglés)', items: [
      { h: 'Call after the email', t: '“Hey [Nombre del dueño], it’s [tu nombre] from GrowthApex, I sent you an email yesterday about the website we built for [Negocio].” (pause) “It’s a sales call and a quick one, so if you’d rather I didn’t call again, just say and I’ll note it. Is there a particular reason you don’t have a website right now?”' },
      { h: 'Price', t: '“So it stays like this with the changes you mentioned, on your own domain, live within 48 hours. It’s 1,000 to set up, half now and half when you approve it, and 69 a month that covers hosting, the domain and small changes. Cancel anytime. Want us to get it live?”', tip: 'UK/US prices are in £/$ and carry no VAT.' },
    ],
  },
];

window.OBJECTIONS = ['Estamos muy liados', 'No la necesitamos, vamos llenos', 'Con Instagram nos basta', 'No sé si la usaría', 'Mándame información',
  'Es caro', 'No quiero permanencias', 'Ya tenemos a alguien', 'Mi sobrino me la hace', 'Lo tengo que pensar', 'Lo tengo que hablar con mi socio',
  'No me fío de estas cosas', 'No me interesa'];
