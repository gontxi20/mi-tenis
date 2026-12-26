// Contenido narrativo. Tokens: %N jugador, %F amistad, %C tramposo, %S estrella, %P pareja, %K entrenador, %Y país, %M ciudad natal
// [o|a] género del jugador (y de su circuito) · {o|a} género de la pareja · ~o|a~ género del entrenador
// Opción: [etiqueta, efectos, texto]  o  [etiqueta, prob, efectosA, textoA, efectosB, textoB]
const EV = {};
const E = (id, m, t, x, o) => { EV[id] = Object.assign({ id, w: 1, cd: 45, g: 'life', sc: 'pista' }, m, { t, x, o }); };
const itf = s => s.rank > 450, ch = s => s.rank <= 450 && s.rank > 110, atp = s => s.rank <= 110;
const ad = s => s.age >= 18;

/* ───────── VIDA EN EL CIRCUITO ───────── */
E('hostal', { c: itf, sc: 'hotel' }, 'La habitación 7', 'El hostal del torneo huele a humedad y tu compañero de cuarto ronca como un tractor. Mañana juegas a las nueve.', [
  ['Pagar un hotel decente', { $: -140, en: 10, mo: 3 }, 'Sábanas limpias y silencio. Tu cuenta corriente ha llorado un poco, pero tú has dormido ocho horas.'],
  ['Tapones y a aguantar', .5, { men: .8, en: -4 }, 'Duermes a ratos. Descubres que puedes competir cansad[o|a] y enfadad[o|a], y eso también es un golpe.', { en: -14, mo: -3 }, 'A las cuatro de la mañana conoces cada grieta del techo.'],
  ['Irte a dormir a la furgoneta de %F', { am: 7, en: -7, mo: 4 }, 'Os reís hasta las dos hablando de lo que haréis cuando seáis ric[os|as]. La espalda no opina lo mismo.']]);
E('cuerdas', { c: itf }, 'Un raquetero sin cuerdas', 'Se te han roto dos cordajes en un entrenamiento y encordar aquí cuesta un ojo de la cara.', [
  ['Aprender a encordar tú', { fon: .5, $: -260, f: 'encorda' }, 'Compras una máquina de segunda mano. Tres tutoriales y dos ampollas después, tus raquetas suenan como quieres.'],
  ['Encordar para otr[os|as] y cobrar', { $: 380, en: -9 }, 'Medio cuadro acaba haciendo cola en tu puerta. Te sacas un dinerito y todos los chismes del circuito.'],
  ['Jugar con lo que hay', .4, { men: .7 }, 'Tensión rarísima. Te obligas a jugar con más margen y funciona.', { form: -1.2, load: 6 }, 'La bola se va por todas partes y el codo empieza a protestar.']]);
E('bus', { c: itf, sc: 'viaje' }, 'Catorce horas de autobús', 'El vuelo al siguiente torneo cuesta más que el premio de la semana. Hay un autobús nocturno.', [
  ['Coger el autobús', { $: 160, en: -12, men: .5 }, 'Llegas con el cuello torcido y una libreta llena de ideas sobre tu juego. Algo se aprende mirando carreteras.'],
  ['Pagar el vuelo', { $: -290, en: 4 }, 'Aterrizas a tiempo para entrenar con luz. Nadie te ha dado un premio por sufrir de más.'],
  ['Compartir coche con desconocid[os|as]', .7, { mo: 6, en: -5, $: 60 }, 'Un camionero jubilado y una violinista. Las mejores nueve horas del mes.', { mo: -4, en: -13, $: -70 }, 'El coche se avería en mitad de la nada. Llegáis en grúa.']]);
E('arbitro', { c: s => s.rank > 200 }, 'Sin jueces de línea', 'En estas pistas cada un[o|a] canta sus bolas. Una pelota tuya ha botado fuera por un dedo. Tu rival te mira: no la ha visto.', [
  ['Decir que ha sido fuera', { rep: 7, men: .5, mo: 3 }, 'Tu rival asiente, sorprendid[o|a]. El supervisor también lo ha visto. En este mundo esas cosas se cuentan.'],
  ['Callarte', { rep: -5, form: .5, mo: -3 }, 'Punto para ti. Nadie dice nada. Por la noche te acuerdas de la marca más de lo que querrías.'],
  ['Pedir que se repita', { rep: 1 }, 'Una salida intermedia. Ni héroe ni villan[o|a].']]);
E('racha', { c: s => s.form < -2, w: 2 }, 'No te entra una bola', 'Llevas semanas perdiendo partidos que tenías ganados. El vestuario empieza a mirarte con esa cara de pena.', [
  ['Encerrarte a entrenar', .45, { form: 3, load: 10 }, 'Mil derechas al día hasta que el brazo recuerda. Sales del túnel.', { form: -1, load: 14, mo: -7 }, 'Cuanto más aprietas, más se cierra la muñeca.'],
  ['Desaparecer una semana', { mo: 9, form: 2, en: 12 }, 'Sin móvil, sin raqueta. Cuando vuelves, la bola se ve más grande.'],
  ['Hablarlo con alguien que haya pasado por ello', { men: 1.2, mo: 5, form: 1.4 }, 'Un veterano te cuenta su año negro. «Nadie se acuerda ya», dice. Te ayuda más que cualquier cesta de bolas.']]);
E('enracha', { c: s => s.form > 3, w: 1.5 }, 'Todo entra', 'Estás en ese estado raro en que la pelota llega despacio. Todo el mundo quiere opinar sobre qué hacer con él.', [
  ['Jugar todo lo que puedas', { form: 1.5, load: 13, en: -10 }, 'Añades partidos, exhibiciones, lo que sea. No quieres que se acabe.'],
  ['No tocar nada: misma rutina, misma camiseta', { form: 1, men: .4 }, 'La camiseta empieza a tener vida propia, pero ¿quién se atreve a lavarla?'],
  ['Aprovechar para celebrar', { mo: 8, form: -1, en: -5 }, 'Una cena larga con la gente que estaba cuando no ganabas a nadie.']]);
E('sorteo', { c: s => s.rank < 700 }, 'El sorteo más cruel', 'Te toca de primeras el máximo favorito. Tu grupo de WhatsApp ya te da el pésame.', [
  ['Estudiar todos sus partidos', { res: 1, en: -4 }, 'Tres noches de vídeo. Descubres que, bajo presión, siempre saca al mismo sitio.'],
  ['Ir sin nada que perder', { mo: 6, form: 1 }, 'Decides divertirte. Qué concepto.'],
  ['Pensar ya en el siguiente torneo', { en: 7, mo: -3 }, 'Reservas el tren de vuelta por si acaso. Por si acaso.']]);
E('lluvia', { sc: 'hotel' }, 'Tres días de lluvia', 'La organización repite «en una hora actualizamos» desde el martes. El vestuario es una guardería.', [
  ['Torneo de cartas', { am: 5, mo: 5, rep: 2 }, 'Pierdes veinte euros y ganas media docena de amig[os|as] en cuatro idiomas.'],
  ['Buscar un gimnasio', { fis: .8, en: -4 }, 'Encuentras uno con tres mancuernas y un ventilador. Suficiente.'],
  ['Dormir', { en: 14 }, 'Batís récords, tú y la almohada.'],
  ['Explorar la ciudad', { mo: 8, en: -3 }, 'Mercado, un museo diminuto y la mejor sopa de tu vida. Por primera vez recuerdas el nombre de un sitio por algo que no es una derrota.']]);
E('publico', { c: s => s.rank < 600, sc: 'grada' }, 'Un grito en la grada', 'Un espectador lleva todo el partido insultándote en cada saque. Es tu cambio de lado.', [
  ['Pedir al juez que lo expulse', { rep: 1, men: .2 }, 'Tarda diez minutos y se va aplaudiéndose a sí mismo. Al menos se calla.'],
  ['Contestarle con humor', .6, { fame: 4, mo: 5 }, 'La grada entera se ríe. El vídeo da la vuelta al mundo.', { fame: 3, rep: -4 }, 'Lo que en tu cabeza era gracioso, en el vídeo no lo parece tanto.'],
  ['Usarlo de gasolina', .5, { men: 1.3, form: 1 }, 'Le dedicas el siguiente ace con la mirada. Y el siguiente.', { men: -.5, form: -1, mo: -4 }, 'Te pasas dos juegos buscándole la cara en vez de buscar la bola.']]);
E('idioma', { c: s => s.age < 27, sc: 'viaje', cd: 90 }, 'Horas muertas de aeropuerto', 'Haces la cuenta: pasas unas trescientas horas al año esperando aviones.', [
  ['Aprender idiomas', { men: .8, fame: 2, f: 'idiomas' }, 'Empiezas por los tacos y acabas dando entrevistas. La gente te trata distinto cuando lo intentas.'],
  ['Matricularte en la universidad a distancia', { men: 1, $: -900, en: -5, f: 'estudia' }, 'Primera asignatura: estadística. Tus porcentajes de primer saque nunca volverán a ser inocentes.'],
  ['Videojuegos con %F', { am: 6, mo: 6 }, 'Lleváis 214 a 209. Ese sí que es un clásico.'],
  ['Leer biografías de campeones', { men: .9 }, 'Todos tuvieron miedo. Ninguno lo dijo entonces.']]);
E('examen', { c: s => s.f.estudia && !s.f.titulo, w: 1.3, cd: 14, sc: 'casa' }, 'Examen final a las cinco', 'La universidad te ha puesto un examen el mismo día en que querías entrenar con un grupo muy bueno.', [
  ['Hacer el examen', .75, { men: .7, mo: 6, cnt: 'exam' }, 'Aprobado. Tu madre lo ha puesto en la nevera, junto a tu primer trofeo.', { mo: -5 }, 'Te quedas en blanco en la segunda pregunta. Habrá que repetir.'],
  ['Ir al entrenamiento', { fon: .9, form: .6 }, 'Las mejores bolas del año. El profesor no contesta a tu correo.'],
  ['Dejar la carrera', { en: 5, mo: -2, f: '-estudia' }, 'Cierras el portátil con un alivio que tiene algo de pena.']]);
E('titulo', { c: s => s.cnt.exam >= 3 && !s.f.titulo, w: 9, once: 1, sc: 'casa' }, 'Licenciad[o|a]', 'Contra todo pronóstico, has terminado los estudios entre aviones y vestuarios.', [
  ['Ir a la ceremonia', { mo: 14, fam: 10, men: 1.5, f: 'titulo' }, 'Toga, foto y tus padres llorando en tercera fila. Hay derrotas que, desde hoy, dan menos miedo.'],
  ['Que manden el papel por correo', { men: 1.5, f: 'titulo' }, 'Llega doblado. Aun así lo enmarcas.']]);
E('mudanza', { c: s => s.age >= 18 && s.rank > 60 && !s.f.academia && !s.f.solo, w: 1.4, cd: 40, sc: 'pista' }, 'Una academia grande', 'Te ofrecen una plaza en una academia de prestigio, lejos de casa: ocho pistas, preparadores y nadie que te conozca.', [
  ['Irte', { fon: 1.5, fis: 1.2, pot: 1.5, fam: -8, mo: -7, $: -2500, f: 'academia' }, 'La primera noche cenas sol[o|a]. A la tercera semana ya golpeas la bola distinto.'],
  ['Quedarte en tu club de siempre', { mo: 7, fam: 5, f: 'solo' }, 'El conserje te abre la pista a las siete aunque el club abra a las nueve. Eso no lo ofrecen los folletos.'],
  ['Negociar una temporada de prueba', .55, { fon: 1, fis: .8, pot: .7, $: -900 }, 'Aceptan. Coges lo mejor y vuelves con la libreta llena.', { mo: -3 }, '«O dentro o fuera», dicen. Fuera, entonces.']]);
E('wild', { c: s => s.rank > 105 && s.rank < 500, w: 1.4, cd: 22, sc: 'casa' }, 'Una llamada de la federación', 'Hay una invitación libre para un torneo grande y tu nombre está sobre la mesa. A cambio, quieren que dejes tu equipo y entrenes en su centro unos meses.', [
  ['Aceptar todo', { wc: 1, co: -18, form: -.5, rep: -1 }, 'Estás dentro del cuadro. En casa, el silencio de tu gente pesa más que la carta.'],
  ['Pedir la invitación sin condiciones', s => .25 + s.fame / 150, { wc: 1, rep: 3 }, 'Cuelgan. A los dos días, vuelven a llamar. Es tuya.', { mo: -3 }, 'Se la dan a otr[o|a]. Te enteras por redes.'],
  ['Rechazarla y ganártelo jugando', { men: 1.2, co: 6, mo: 3 }, 'Orgullo o estupidez, según a quién preguntes. Tú duermes bien.']]);
E('entrenaNinos', { c: s => s.age > 19, sc: 'pista' }, 'Veinte niños y un cubo de bolas', 'Tu antiguo club te pide que des una clase el sábado. Es tu único día libre.', [
  ['Ir', { mo: 9, fame: 2, en: -4, rep: 3, fam: 3 }, 'Una niña te pregunta si siempre has tenido miedo de fallar. No tienes respuesta preparada.'],
  ['Mandar un vídeo de ánimo', { fame: 1 }, 'Lo proyectan en la cafetería. Se corta a los diez segundos, pero aplauden.'],
  ['Decir que no puedes', { en: 6 }, 'Necesitabas ese sábado. De verdad.']]);
E('raqueta', { c: s => s.rank < 900, cd: 60 }, 'La raqueta de otra marca', 'Un representante te deja probar un modelo nuevo. Más potencia, menos control. Con contrato incluido.', [
  ['Cambiar de raqueta', .5, { saq: 2, fon: 1, $: 3000, form: -.5 }, 'Tras tres semanas horribles, el saque te sale como un cañonazo.', { form: -3, fon: -.6, $: 3000 }, 'El dinero está bien. Las bolas, en la valla.'],
  ['Seguir con la tuya', { fon: .5, mo: 2 }, 'Tiene la pintura saltada y se llama Manoli. No se toca.'],
  ['Pintar la tuya como la nueva y cobrar', .65, { $: 3000, rep: -2 }, 'Un clásico del circuito. Nadie se da cuenta.', { $: 300, rep: -7, fame: 2 }, 'Un foro de frikis del material tarda cuatro horas en descubrirlo.']]);
E('superst', { cd: 70 }, 'El ritual', 'Has ganado tres partidos seguidos pisando la línea con el pie izquierdo. ¿Casualidad?', [
  ['Convertirlo en norma', { men: .6, f: 'ritual' }, 'También colocas las botellas en fila. Y te tocas la oreja. Esto se está yendo de las manos.'],
  ['Pisarla con el derecho a propósito', .6, { men: 1 }, 'No pasa nada. Absolutamente nada. Qué liberación.', { men: -.4, form: -1 }, 'Doble falta. Doble falta. Doble falta.']]);
E('ritualroto', { c: s => s.f.ritual, once: 1, w: 2 }, 'Alguien ha movido tus botellas', 'Un recogepelotas, con toda su buena intención, ha ordenado tu silla. Se te ha acelerado el pulso.', [
  ['Volver a colocarlas', { men: -.4, mo: 1 }, 'El juez te avisa por tiempo. Las botellas, eso sí, impecables.'],
  ['Dejarlas así', { men: 1.6, f: '-ritual' }, 'Juegas el mejor set del mes con las botellas torcidas. Le regalas una muñequera al chaval.']]);
E('noticia', { c: s => s.rank < 350, sc: 'prensa' }, 'Una pregunta con trampa', 'En rueda de prensa te preguntan qué opinas de lo que cobran l[os|as] tenistas de ranking bajo.', [
  ['Decir lo que piensas', .6, { rep: 9, fame: 5, f: 'portavoz' }, 'Tu respuesta se comparte miles de veces. En el vestuario de los torneos pequeños tienes un altar.', { rep: 5, fame: 4, mo: -4, $: -500 }, 'La organización te llama «malinterpretad[o|a]». Un patrocinador se pone nervioso.'],
  ['«Yo me centro en mi tenis»', { men: .2 }, 'Siete palabras. El periodista ni las apunta.'],
  ['Hacer una broma', { fame: 4, mo: 2 }, 'Risas. Mañana titular; pasado, olvido.']]);
E('sindicato', { c: s => s.f.portavoz && s.rank < 200, once: 1, w: 3, sc: 'prensa' }, 'La representante del vestuario', 'Quieren que te presentes al consejo de jugador[es|as]. Son reuniones, correos y enemigos con corbata.', [
  ['Presentarte', { rep: 14, en: -7, men: 1, fame: 5, f: 'consejo' }, 'Sales elegid[o|a]. Tu primera propuesta: que las duchas de los torneos pequeños tengan agua caliente. Gana por unanimidad.'],
  ['Apoyar desde fuera', { rep: 4 }, 'Firmas, difundes y sigues entrenando a tus horas.'],
  ['Apartarte del tema', { rep: -5, en: 5 }, 'Alguien tenía que hacerlo. No serás tú.']]);

/* ───────── FIESTA Y OCIO ───────── */
E('fiesta1', { c: ad, sc: 'fiesta', cd: 18, w: 1.3 }, 'La fiesta de jugador[es|as]', 'Terraza, música y medio circuito bailando fatal. Tienes entrenamiento a las ocho.', [
  ['Quedarte hasta que cierren', .5, { mo: 13, en: -17, am: 6, fame: 3 }, 'A las cinco estás enseñando un baile de %Y a siete nacionalidades. Hacía meses que no te reías así.', { en: -22, mo: 3, fame: 3, rep: -5, co: -6 }, 'Alguien sube un vídeo. %K lo ve antes que tú.'],
  ['Una copa y a casa', { mo: 6, en: -4 }, 'Llegas, saludas, te ríes, te vas. Nadie se acuerda de a qué hora desapareciste.'],
  ['No ir', { en: 7, mo: -4, men: .3 }, 'Oyes la música desde la cama. Miras el techo. Te duermes a las once.']]);
E('fiesta2', { c: s => ad(s) && s.$ > 20000, sc: 'fiesta', cd: 30 }, 'Un yate con gente que no conoces', 'Un empresario te invita a pasar el fin de semana en su barco. Habrá influencers, un DJ y muy poco tenis.', [
  ['Subirte', .5, { mo: 9, fame: 9, en: -13, $: 6000 }, 'Vuelves quemad[o|a] por el sol y con un contrato de gafas en el bolsillo.', { fame: 6, rep: -9, en: -16 }, 'Las fotos no dicen nada malo. Los titulares, sí.'],
  ['Declinar y hacer una barbacoa con l[os|as] de siempre', { mo: 9, am: 7, fam: 4 }, 'Se quema la mitad de la carne. Es el mejor día del verano.'],
  ['Mandar a tu agente', { $: 1500 }, 'Vuelve con contactos, resaca y tres tarjetas mojadas.']]);
E('karaoke', { c: ad, sc: 'fiesta', cd: 60 }, 'Karaoke a las dos', 'Has perdido en primera ronda y tu vuelo sale pasado mañana. El bar de enfrente tiene karaoke.', [
  ['Cantar', { mo: 12, fame: 3, en: -8 }, 'Desafinas con una fe conmovedora. Alguien del público lleva la camiseta de quien te ha ganado hoy, y te aplaude.'],
  ['Mirar desde la barra', { mo: 4, en: -4 }, 'Hablas con un camarero que de joven fue 340 del mundo. «Yo también iba a llegar», dice. No suena triste.'],
  ['Ver el vídeo de la derrota', { res: .8, mo: -5 }, 'Aprendes mucho. No lo disfrutas nada.']]);
E('surf', { sc: 'playa', cd: 50 }, 'Una semana junto al mar', 'Entre torneo y torneo te quedan seis días libres y una costa enorme.', [
  ['Aprender a surfear', .75, { mo: 11, fis: .7, en: 5 }, 'Te caes doscientas veces. Ni una sola piensas en tu ranking.', { load: 25, mo: 2 }, 'Te caes doscientas veces. La número doscientos uno, sobre el hombro.'],
  ['Tumbarte y no hacer nada', { en: 18, mo: 6 }, 'El arte perdido de no hacer nada. Se te da mejor de lo que creías.'],
  ['Correr por la arena', { fis: 1.5, en: -6 }, 'Las piernas te odian hoy. Te lo agradecerán en el tercer set.']]);
E('perro', { c: s => s.age > 18 && !s.f.perro, cd: 60, sc: 'casa' }, 'Un perro en el aparcamiento', 'Lleva tres días siguiéndote del hotel a las pistas. Hoy ha dormido sobre tu raquetero.', [
  ['Quedártelo', { mo: 13, $: -400, f: 'perro' }, 'Se llama Tie-Break. Ladra en las dobles faltas.'],
  ['Encontrarle una familia', { mo: 5, rep: 3 }, 'La cocinera del club se lo lleva. Cada año te manda una foto por Navidad.'],
  ['No encariñarte', { mo: -3 }, 'El autobús arranca. Miras por la ventanilla más de la cuenta.']]);
E('perro2', { c: s => s.f.perro, cd: 30, sc: 'casa' }, 'Tie-Break se ha comido el pasaporte', 'El avión sale en siete horas. Tu perro te mira sin el menor remordimiento.', [
  ['Correr a comisaría', .6, { mo: 4, en: -5 }, 'Te hacen uno de urgencia. El policía quiere una foto. Con el perro.', { form: -1.2, $: -400, mo: 1 }, 'Vuelo perdido, vuelo nuevo, bolsillo nuevo.'],
  ['Tomártelo como una señal y descansar un par de días', { en: 11, mo: 5 }, 'Paseos largos por el monte. Tie-Break lo tenía todo planeado.']]);

/* ───────── AMISTAD ───────── */
E('am1', { c: s => s.t > 0, once: 1, w: 8, sc: 'hotel' }, '%F no tiene para la inscripción', 'Os conocéis desde l[os|as] diez años. Compartís habitación, encordador y sueños. Hoy te confiesa que se ha quedado sin dinero.', [
  ['Pagarle la semana', { $: -350, am: 16, mo: 4, f: 'amDebe' }, '«Te lo devolveré cuando gane un Grand Slam.» Os dais la mano, muy seri[os|as].'],
  ['Proponerle jugar dobles y repartir', { am: 9, saq: .6, $: 120 }, 'Ganáis dos rondas y una caja de barritas. Tu volea mejora por pura necesidad.'],
  ['Decirle que tú tampoco llegas', { am: -9 }, 'Es verdad a medias. %F lo nota y no dice nada, que es peor.']]);
E('am2', { c: s => s.rel.am > 45 && s.t > 8, once: 1, w: 3 }, 'Os ha tocado el mismo lado del cuadro', 'Mañana entrenáis junt[os|as] como cada día. Pasado, quizá os crucéis en pista. %F bromea con dejarte ganar.', [
  ['Bromear también', { am: 5, mo: 4 }, '«Te dejo tres juegos, no te quejes.» La risa quita hierro a algo que pesa.'],
  ['Hablar en serio: pase lo que pase, cena después', { am: 11, men: .8 }, 'Trato hecho. Seguiréis haciéndolo toda la carrera.'],
  ['Entrenar por separado esta semana', { am: -9, form: 1.3 }, 'Profesional. Quizá demasiado.']]);
E('am3', { c: s => s.rel.am > 25 && s.rank < 350 && s.t > 18, once: 1, w: 3, sc: 'hotel' }, 'La envidia tiene buena letra', '%F lleva meses estancad[o|a] mientras tú subes. Un mensaje a las tres de la madrugada: «Me alegro por ti, pero me cuesta».', [
  ['Coger un tren para verl[o|a]', { am: 16, en: -9, mo: 4 }, 'Desayunáis sin hablar de tenis. Al despedirse te abraza un segundo más de lo normal.'],
  ['Responder con cariño por la mañana', { am: 4 }, '«Gracias, de verdad.» Y un emoji. No se arregla, pero no se rompe.'],
  ['No contestar', { am: -18, en: 3 }, 'Dos rayas azules. Semanas de silencio.']]);
E('am4', { c: s => s.t > 30 && s.rel.am > 30 && s.age > 21, once: 1, w: 4, sc: 'hospital' }, 'La rodilla de %F', 'Un mal apoyo, un ruido seco. El médico dice que no volverá a competir a alto nivel.', [
  ['Ofrecerle un sitio en tu equipo', { am: 20, mo: 8, $: -4000, f: 'amEquipo', fon: 1.2, men: 1 }, 'Llora, dice que no, dice que sí. Nadie conoce tu derecha mejor que %F.'],
  ['Pagarle la operación y la vuelta a los estudios', { am: 18, $: -9000, mo: 6, f: 'amEstudia' }, 'Se matricula en fisioterapia. «Algún día te arreglaré yo a ti.»'],
  ['Visitarl[o|a] en el hospital', { am: 7, mo: -4 }, 'Le llevas revistas. No sabéis qué hacer con las manos.'],
  ['Mandarle un mensaje: tienes torneo', { am: -20, form: .5 }, 'Juegas bien esa semana. No recuerdas ni un punto.']]);
E('am5', { c: s => s.f.amEstudia && s.t > 60, once: 1, w: 5, sc: 'casa' }, '%F, fisioterapeuta', 'Se ha graduado y te llama para darte la noticia. Hay un silencio, de esos que piden algo.', [
  ['«¿Cuándo empiezas conmigo?»', { am: 14, mo: 10, f: 'amEquipo', load: -25, fis: 1 }, 'Aparece al día siguiente con una camilla plegable y una sonrisa de oreja a oreja.'],
  ['Felicitarl[o|a] y desearle suerte', { am: 2, mo: 2 }, 'Abre una consulta en %M. En la pared hay una foto de l[os|as] dos.']]);
E('am6', { c: s => s.rel.am > 45 && s.age > 25, once: 1, w: 3, sc: 'cita' }, 'Una boda en mal momento', '%F se casa. Quiere que seas su padrin[o|a]. Es la semana de un torneo que te viene de maravilla.', [
  ['Estar en la boda', { am: 18, mo: 14, en: 5, form: -.4 }, 'Tu discurso arranca lágrimas y una carcajada. El trofeo de esa semana lo gana alguien cuyo nombre has olvidado.'],
  ['Volar la misma noche tras la ceremonia', .5, { am: 10, en: -18, mo: 6 }, 'Llegas a pista con arroz en el pelo. Compites. No sabes cómo.', { am: 3, en: -20, form: -2 }, 'Te pierdes el baile y, al día siguiente, el partido.'],
  ['Jugar el torneo', { am: -22, form: 1.8 }, 'Ganas tres partidos. Ves las fotos en el móvil, en un vestuario vacío.']]);
E('amfix', { c: s => s.f.chOn && s.t > 26 && s.rel.am > 20 && !s.f.amEquipo && !s.f.amEstudia, once: 1, w: 4, sc: 'noche' }, 'Lo que hizo %F', 'Te lo cuenta en un banco, a oscuras: hace un año, desesperad[o|a] por dinero, perdió un partido a propósito. El sobre venía de la gente de %C.', [
  ['Convencerl[o|a] de contarlo a la autoridad', { am: 8, rep: 7, ch: 14, f: ['amConfiesa', 'prueba'] }, 'Le cae una sanción corta y se quita un peso enorme. Tú tienes ahora algo más: un nombre y una fecha.'],
  ['Guardar el secreto', { am: 12, mo: -7, f: 'secreto' }, '«No se lo diré a nadie.» Desde esa noche, cada vez que veis a %C, miráis al suelo.'],
  ['Alejarte', { am: -30, mo: -6 }, 'Te levantas del banco sin despedirte. Oyes tu nombre una vez. No te giras.']]);
E('secreto2', { c: s => s.f.secreto, once: 1, w: 3, sc: 'prensa' }, 'Un correo anónimo', '«Sé lo de %F. Sé que tú también lo sabes.» Sin firma. Sin petición. Todavía.', [
  ['Ir junt[os|as] a la autoridad', { am: 6, rep: 4, mo: 5, f: ['-secreto', 'amConfiesa', 'prueba'] }, 'Tarde, pero vais. Os toman declaración durante cinco horas. Al salir, comprais helado.'],
  ['Borrarlo', .5, { mo: -4 }, 'Nunca llega un segundo correo. Lo esperas durante años.', { rep: -14, fame: 6, am: -8, mo: -10 }, 'Un mes después lo publica una web. Tu nombre sale en el tercer párrafo.']]);

/* ───────── EL TRAMPOSO ───────── */
E('ch1', { c: s => s.t > 1, once: 1, w: 7 }, '%C', 'Pista 9, sin juez. %C canta fuera una bola que ha pisado la línea entera. Sonríe mientras borra la marca con la suela.', [
  ['Llamar al supervisor', { ch: 14, rep: 4, men: .5, f: 'chOn' }, 'Se queda a mirar y las bolas vuelven a ser buenas. Al darte la mano, aprieta. «Te vas a cansar tú antes que yo.»'],
  ['Devolvérsela: cantar fuera la siguiente', { ch: 10, rep: -6, form: .6, f: ['chOn', 'chSucio'] }, 'Funciona. Y eso es lo que más te inquieta de camino a la ducha.'],
  ['Tragar y ganarle los puntos por un metro', .5, { men: 1.5, ch: 8, f: 'chOn' }, 'Apuntas lejos de las líneas y le ganas igual. No te mira al darte la mano.', { mo: -7, ch: 8, f: 'chOn' }, 'Te roba dos bolas más. En el autobús no puedes pensar en otra cosa.']]);
E('ch2', { c: s => s.f.chOn && s.t > 9, once: 1, w: 4, sc: 'hotel' }, 'Un rumor con tu nombre', 'Alguien va diciendo que tomas «cosas». No hace falta ser detective: %C lo cuenta en cada cafetería.', [
  ['Encararte en el vestuario', .5, { ch: 16, rep: 3, mo: 4 }, 'Le dices a la cara lo que todos piensan. Nadie aplaude, pero alguien te deja sitio en el banco.', { ch: 18, rep: -6, $: -800 }, 'Hay empujones. Multa para ambos, y él ríe.'],
  ['Publicar tus controles antidopaje', { rep: 9, fame: 3, ch: 8 }, 'Una carpeta de PDF aburridísimos. El rumor se muere de aburrimiento.'],
  ['Ignorarlo', .55, { men: .8 }, 'A las tres semanas ya hablan de otra persona.', { rep: -7, mo: -5 }, 'El silencio, a veces, suena a confesión.']]);
E('ch3', { c: s => s.f.chOn && ad(s) && s.t > 14 && s.rank > 90, once: 1, w: 4, sc: 'noche' }, 'El sobre', 'Un hombre muy educado, amigo de %C, te invita a un café. Solo tendrías que perder un set. Uno. En el sobre hay más dinero del que has ganado este año.', [
  ['Levantarte e irte', { men: .6, rep: 2, ch: 6 }, 'Pagas tu café. Es lo más caro que has comprado nunca.'],
  ['Denunciarlo a la unidad de integridad', { rep: 10, ch: 18, en: -4, f: 'prueba' }, 'Dos agentes, tres horas, un formulario interminable. «Sabíamos el cómo. Ahora tenemos el quién.»'],
  ['Coger el sobre', { $: 14000, rep: -4, mo: -12, men: -1, f: 'fix', later: ['investiga', 14] }, 'Pierdes el set 6-3. Fallas tan bien que nadie sospecha. Nadie, salvo %F, que ha dejado de aplaudir.']]);
E('investiga', { g: 'fijo', sc: 'prensa' }, 'La unidad de integridad quiere verte', 'Tienen movimientos bancarios, mensajes y un partido tuyo subrayado en amarillo. La sala no tiene ventanas.', [
  ['Confesar y colaborar', { ban: 6, rep: -18, mo: -10, $: -14000, f: ['confeso', 'prueba', '-fix'], men: 1 }, 'Media temporada fuera y tu nombre en los periódicos. También el de %C, que esta vez no sonríe.'],
  ['Negarlo todo', .35, { rep: -6, mo: -8, f: '-fix' }, 'No tienen suficiente. Sales a la calle libre y con las manos heladas.', { ban: 15, rep: -40, mo: -18, $: -30000, f: ['sancionado', '-fix'] }, 'Tienen más de lo que decían. La sanción larga es por la trampa; la vergüenza, por mentir.']]);
E('ch4', { c: s => s.f.chOn && s.t > 22 && s.rank < 420, once: 1, w: 4, sc: 'hotel' }, 'Un vídeo en tu bandeja', 'Un recogepelotas te ha mandado una grabación: %C recibe instrucciones por un auricular escondido en la gorra.', [
  ['Entregarlo a la organización', { ch: 20, rep: 8, f: 'prueba' }, 'Te dan las gracias por escrito y te piden silencio. La maquinaria es lenta, pero arranca.'],
  ['Subirlo a tus redes', .5, { fame: 13, ch: 26, f: 'expuesto' }, 'Tres millones de visualizaciones. %C cierra sus cuentas. Durante unas semanas eres la persona más famosa del circuito.', { fame: 10, ch: 26, rep: -8, $: -5000 }, 'Dice que está manipulado y te demanda. El recogepelotas pierde el trabajo.'],
  ['Enseñárselo a %C en privado', .45, { ch: -22, men: .8, f: 'chMiedo' }, 'Se sienta. Por primera vez parece una persona. «¿Qué quieres?» «Que juegues.»', { ch: 24, mo: -4 }, 'Se ríe, te quita el móvil y lo lanza a la piscina.'],
  ['Borrarlo y pensar en tu partido', { form: 1, rep: -2 }, 'No es tu guerra. O eso te repites en el calentamiento.']]);
E('ch5', { c: s => s.f.chOn && s.f.chMiedo, once: 1, w: 5 }, '%C juega limpio', 'Lleva meses sin robar una bola. También lleva meses sin ganar un partido. Te lo encuentras sentado sol[o|a] en las gradas.', [
  ['Sentarte a su lado', { ch: -35, mo: 6, men: 1, f: 'redime' }, '«Mi padre apostaba por mí», dice. «Si perdía, no cenábamos.» Os quedáis hasta que apagan los focos.'],
  ['Pasar de largo', { }, 'Hay gestos que no se deben. Tampoco se olvidan.'],
  ['Recordarle todo lo que hizo', { ch: 18, mo: -3 }, 'Asiente a cada frase. Te vas con menos satisfacción de la prevista.']]);
E('ch6', { c: s => s.f.prueba && s.f.chOn && s.t > 34 && !s.f.redime, once: 1, w: 6, sc: 'prensa' }, 'La caída de %C', 'Sale la noticia: tres años de sanción. Los periodistas te esperan en la puerta con los micrófonos en alto.', [
  ['Celebrarlo ante las cámaras', { fame: 6, rep: -4, mo: 6, f: 'chCaido' }, '«El tenis está hoy más limpio.» Verdad, aunque en las fotos sales sonriendo demasiado.'],
  ['Pedir que el sistema proteja a quien lo denuncia', { rep: 14, fame: 5, f: 'chCaido' }, 'Tu frase acaba en el nuevo reglamento. Ese fue, quizá, tu mejor golpe del año.'],
  ['No decir nada', { men: .7, f: 'chCaido' }, 'Cruzas entre los micrófonos con los cascos puestos. Hace tiempo que no escuchas esa canción.']]);
E('ch7', { c: s => s.f.chOn && !s.f.chCaido && !s.f.redime && s.rank < 130 && s.t > 30, cd: 28, w: 1.8, sc: 'prensa' }, '%C ha vuelto a hablar', '«%N es un producto de marketing», declara en portada. Justo antes de compartir torneo.', [
  ['Contestar en la pista', { ch: 6, form: .8, men: .4 }, 'No dices ni una palabra. El titular lo pones con la raqueta.'],
  ['Contestar en redes', .5, { fame: 7, ch: 12, mo: 3 }, 'Una sola frase, afiladísima. La imprimen en camisetas.', { fame: 5, ch: 14, form: -1.4 }, 'Pasas tres días leyendo comentarios. Tres días sin pensar en tenis.'],
  ['Invitarl[o|a] a un debate sobre trampas', { rep: 6, ch: 10, fame: 3 }, 'No aparece. Su silla vacía es la foto de la semana.']]);
E('ch8', { c: s => s.f.chCaido && s.t > 60, once: 1, w: 4, sc: 'noche' }, 'Una carta sin remite', 'Es de %C. Cumplió la sanción. Da clases en un pueblo y te pide, sin adornos, perdón.', [
  ['Perdonar', { mo: 10, men: 1.6, ch: -50, f: 'redime' }, 'Contestas con dos líneas. Al echarla al buzón notas que llevabas años cargando un peso que no era tuyo.'],
  ['Guardarla en un cajón', { mo: 1 }, 'Junto a los recibos y las fotos viejas. Quizá algún día.'],
  ['Romperla', { mo: -2, ch: 5 }, 'Pedacitos muy pequeños. Tardas en barrerlos.']]);

/* ───────── LA ESTRELLA ───────── */
E('st1', { c: s => s.rank < 420, once: 1, w: 4 }, 'Entrenar con %S', '%S, lo más grande del circuito, necesita sparring y alguien ha dado tu nombre. Dos horas. Mañana.', [
  ['Darlo todo, como si fuera una final', .5, { st: 14, fon: 1.4, mo: 7, load: 8 }, 'Le ganas un set. Se acerca a la red, muy seri[o|a]: «¿De dónde has salido tú?»', { fon: 1, load: 14, st: 4 }, 'Te pasa por encima. Aun así, vuelves al hotel flotando.'],
  ['Observar y copiar', { res: 1.4, men: 1, st: 5 }, 'Lo que más te impresiona no es la derecha. Es cómo respira entre punto y punto.'],
  ['Preguntarle todo en el descanso', { st: 11, men: 1.6 }, '«El secreto es aburrirse bien», dice. Tardarás años en entenderlo.']]);
E('st2', { c: s => s.rank < 60 && s.rel.st > 5, once: 1, w: 3, sc: 'cita' }, 'Cena con %S', 'Te invita a cenar y habla poco. Al final, suelta: «Estoy cansad[o|a]. No se lo digas a nadie».', [
  ['Guardar la confidencia', { st: 16, men: .9 }, 'Os volvéis a ver. No sois exactamente amig[os|as]: es algo más raro y más raro de encontrar.'],
  ['Usarlo la próxima vez que juguéis', { form: 1.6, st: -14, rep: -3 }, 'Alargas cada punto. Funciona, y %S sabe perfectamente por qué.'],
  ['Contárselo a un periodista amigo', { st: -30, rep: -12, $: 5000, fame: 3 }, 'Portada. En el vestuario, tu taquilla queda de pronto muy aislada.']]);
E('st3', { c: s => s.rank < 40 && s.t > 50, once: 1, w: 3 }, 'La última temporada de %S', 'Anuncia que se retira. Quiere que seas su pareja de dobles en su último torneo. Eso significa llegar más cansad[o|a] a tu cuadro individual.', [
  ['Aceptar', { st: 20, mo: 13, fame: 10, en: -11, saq: 1 }, 'Perdéis en semifinales y la grada no os deja iros. Te regala su muñequera, mojada y todo.'],
  ['Declinar con respeto', { form: .8, st: -4 }, '«Lo entiendo», dice. Y lo entiende: hizo lo mismo una vez, y todavía se acuerda.'],
  ['Pedirle que sea tu mentor[|a]', s => s.rel.st > 12 ? .75 : .3, { men: 2.4, pot: 2, st: 10 }, '«Una llamada a la semana. Y no te quejes.» No te quejas.', { st: 2 }, '«Quiero aprender a no madrugar.» Te da un abrazo y un número de teléfono al que nunca contesta.']]);

/* ───────── ROMANCE: CONOCERSE ───────── */
const solt = s => ad(s) && !s.pa && s.rom !== 'n';
const M = (id, cand, m, t, x, o) => E(id, Object.assign({ c: solt, cand, sc: 'cita', w: 2.2, cd: 60 }, m), t, x, o);
M('meMus', 'música', { sc: 'fiesta' }, 'Alguien canta en el bar', '%P toca en un local medio vacío. Entre canción y canción se fija en tu raquetero y dedica la siguiente «a quien ha venido a perder».', [
  ['Invitarl{o|a} a algo', { meet: 1, mo: 10, en: -5 }, 'Habláis hasta que recogen las sillas. No sabe contar un tie-break. Te parece perfecto.'],
  ['Dejar una nota con tu número', .55, { meet: 1, mo: 7 }, 'Tres días después: «¿Eres [el|la] de la raqueta gigante?»', { mo: -1 }, 'Nunca llega el mensaje. Buscas sus canciones de vez en cuando.'],
  ['Aplaudir y volver al hotel', { en: 5 }, 'Tarareas la melodía en el calentamiento.']]);
M('mePer', 'periodista', { c: s => solt(s) && s.rank < 500, sc: 'prensa' }, 'La única pregunta buena', '%P no te pregunta por el partido. Te pregunta qué harías si mañana no pudieras jugar más.', [
  ['Contestar de verdad', { meet: 1, mo: 6, men: .5, fame: 2 }, 'La entrevista acaba. La conversación, no.'],
  ['Devolverle la pregunta', .6, { meet: 1, mo: 7 }, '«Cenar», responde. Cenáis.', { mo: 1 }, '«Aquí pregunto yo.» Sonríe y apaga la grabadora.'],
  ['Dar la respuesta de siempre', { }, '«Partido a partido.» Cierra la libreta con cierta decepción.']]);
M('meMed', 'médic{o|a}', { sc: 'hospital' }, 'Urgencias, 23:40', 'Un esguince leve. %P te venda el tobillo y te riñe por haber terminado el partido.', [
  ['Preguntar a qué hora sale', { meet: 1, mo: 8 }, '«A las ocho de la mañana.» A las ocho estás allí, con dos cafés y muletas.'],
  ['Prometer que te cuidarás', { load: -12, en: 5 }, 'Lo cumples. Más o menos.'],
  ['Mandarle entradas para tu próximo partido', .5, { meet: 1, mo: 8 }, 'Aparece con la bata aún debajo del abrigo.', { mo: -2 }, 'El asiento se queda vacío. Guardia doble, sabrás más tarde.']]);
M('meTen', 'tenista', { c: s => solt(s) && s.rank < 700, sc: 'pista' }, 'Comparten pista, comparten todo', 'No quedan pistas libres. %P, que también compite, propone partir la hora. Golpea como si le debieran dinero.', [
  ['Apostar una cena al mejor de siete', { meet: 1, mo: 9, fon: .5 }, 'Pierdes. O te dejas. Nunca os pondréis de acuerdo.'],
  ['Proponer entrenar junt[os|as] toda la semana', { meet: 1, res: .8, mo: 5 }, 'El miércoles ya no habláis solo de tenis.'],
  ['Entrenar tu media hora', { form: .6 }, 'Eficaz. %P se despide con la raqueta desde lejos.']]);
M('meChef', 'cociner{o|a}', { sc: 'cita' }, 'Mesa para un[o|a]', 'Otra cena sin compañía en otra ciudad. %P sale de la cocina porque has devuelto el plato intacto: «¿Está malo o estás mal?»', [
  ['«Estoy mal»', { meet: 1, mo: 11 }, 'Se sienta. Te trae una sopa que no está en la carta.'],
  ['Pedirle la receta', .5, { meet: 1, mo: 6 }, 'Te la escribe en una servilleta. Debajo, un teléfono.', { mo: 3, en: 2 }, 'Te la escribe en una servilleta. Pone «mucha paciencia».'],
  ['Disculparte y pagar', { mo: -2 }, 'Dejas buena propina. Sigue sin saberte a nada.']]);
M('meArq', 'arquitect{o|a}', { sc: 'viaje' }, 'Asiento 14B', 'Ocho horas de vuelo junto a %P, que dibuja edificios en una libreta y no tiene ni idea de quién eres.', [
  ['Decir a qué te dedicas', .5, { meet: 1, mo: 6 }, '«¿Y de qué trabajas?» Te ríes tanto que se despierta la fila 15.', { mo: 2 }, 'Resulta que odia el tenis. Mucho.'],
  ['Inventarte otra profesión', { meet: 1, mo: 9, f: 'mentirita' }, 'Durante ocho horas eres farer[o|a]. Tendrás que explicarlo tarde o temprano.'],
  ['Ponerte los cascos', { en: 9 }, 'Duermes seis horas. Al despertar, hay un dibujo tuyo durmiendo en la bandeja.']]);
M('meVol', 'veterinari{o|a}', { c: s => solt(s) && s.f.perro, sc: 'casa', w: 4 }, 'Tie-Break se ha tragado una pelota', '%P opera de urgencia a tu perro. A las dos de la mañana sale con la pelota en una bandeja. «¿Es suya?»', [
  ['Invitarl{o|a} a desayunar', { meet: 1, mo: 12, $: -300 }, 'Tie-Break, con su cono en la cabeza, preside la mesa.'],
  ['Dar las gracias y pagar', { $: -300, mo: 6 }, 'El perro se gira varias veces hacia la puerta de la clínica. Traidor.']]);

/* ───────── ROMANCE: HISTORIA ───────── */
const pa = n => s => s.pa && s.pa.st >= n;
E('ro1', { c: s => s.pa && s.pa.st === 1, w: 7, cd: 12, sc: 'cita' }, '¿Qué somos?', 'Lleváis semanas entre mensajes y husos horarios. %P te lo pregunta sin rodeos.', [
  ['«Algo serio»', { pa: 14, stage: 2, mo: 10 }, 'Lo celebráis con un bocadillo de aeropuerto. A los dos os sabe a gloria.'],
  ['«Vamos viendo»', .5, { pa: -4, mo: 2 }, 'Acepta. Por ahora.', { brk: 1, mo: -6 }, '«Yo ya he visto», dice %P. Y se va.'],
  ['«El tenis es lo primero»', { brk: 1, form: 1, mo: -7 }, 'Se levanta, te besa en la frente y te desea suerte. Lo peor es que lo dice en serio.']]);
E('mentira', { c: s => s.pa && s.f.mentirita, once: 1, w: 9, sc: 'cita' }, '«¿Farer[o|a]?»', '%P te ha visto en un anuncio de una parada de autobús.', [
  ['Confesar entre risas', { pa: 12, mo: 6, f: '-mentirita' }, 'Se queda mirándote. Luego empieza a llamarte «mi farer[o|a]». Ya no parará nunca.'],
  ['Decir que tienes un gemelo', .3, { pa: 10, mo: 8, f: '-mentirita' }, 'Es tan ridículo que se le escapa la risa.', { pa: -18, f: '-mentirita' }, 'No le hace ninguna gracia. Ninguna.']]);
E('ro2', { c: pa(2), w: 2, cd: 20, sc: 'viaje' }, 'Su cumpleaños cae en torneo', '%P no dice nada, pero lo menciona tres veces en la misma llamada.', [
  ['Volar a darle una sorpresa', { pa: 17, en: -11, $: -600, mo: 9 }, 'Diez horas de viaje para tres de cena. Abre la puerta en pijama y no cierra la boca en un minuto.'],
  ['Enviar algo muy pensado', .65, { pa: 8, $: -150 }, 'Un paquete con cosas pequeñas y una carta larga. La carta la guarda en la mesilla.', { pa: -6, $: -150 }, 'El paquete llega cuatro días tarde. Y abierto.'],
  ['Llamar por la noche', { pa: -4 }, 'Se corta dos veces. «No pasa nada», dice. Sí pasa.'],
  ['Dedicarle tu victoria', s => s.form > 0 ? .65 : .4, { pa: 11, fame: 4, form: .8 }, 'Ganas y dibujas un corazón torcido en la cámara. Internet se derrite.', { pa: 4, mo: -4 }, 'Pierdes. Le dedicas la derrota. Se ríe, menos mal.']]);
E('ro3', { c: s => s.pa && s.pa.st >= 2 && s.rel.pa < 55, w: 3, cd: 16, sc: 'casa' }, 'La maleta siempre hecha', '«Conozco mejor tu contestador que a ti», dice %P. La maleta para la próxima gira está en la puerta.', [
  ['Deshacer la maleta', { pa: 22, mo: 8, form: -1, en: 9 }, 'Cancelas unos días. Pintáis la cocina de un color espantoso.'],
  ['Pedirle que venga contigo', .55, { pa: 17, mo: 9, $: -900 }, 'Trabaja a distancia desde la grada. Se queja del café de cinco países.', { pa: -7 }, '«Yo también tengo una vida, ¿sabes?» Lo sabes. A veces se te olvida.'],
  ['Prometer que el año que viene será distinto', { pa: -11 }, 'Es la segunda vez que lo prometes. Las cuenta.'],
  ['Irte sin discutir', { pa: -19, men: -.3 }, 'El ruido de las ruedas en el pasillo es lo único que se oye.']]);
E('ro4', { c: s => s.pa && s.pa.st === 2 && s.rel.pa > 55, w: 3, cd: 18, sc: 'casa' }, 'Un cajón, dos cepillos', '%P propone vivir junt[os|as]. Tú pasas en casa ochenta noches al año.', [
  ['Buscar piso', { pa: 15, stage: 3, mo: 12, $: -2500 }, 'Es pequeño y suena el ascensor. Por primera vez, «volver» tiene una dirección.'],
  ['Pedir un poco más de tiempo', { pa: -7 }, 'Asiente despacio. El cepillo vuelve a su neceser.'],
  ['Proponer que se mude al circuito contigo', .5, { pa: 11, stage: 3, mo: 9, $: -3500 }, 'Venden su sofá y compran dos maletas. Una locura de las buenas.', { pa: -10 }, '«Quiero una casa, no un itinerario.»']]);
E('ro5', { c: s => s.pa && s.pa.st === 3 && s.rel.pa > 62 && s.age > 22, w: 3, cd: 18, sc: 'playa' }, 'El anillo en el bolsillo', 'Lleva un mes en tu raquetero, dentro de un calcetín. Hoy hay puesta de sol y nadie alrededor.', [
  ['Preguntar', s => s.rel.pa > 70 ? .92 : .7, { pa: 20, stage: 4, mo: 20, $: -9000, fame: 5 }, '«Sí. Pero yo elijo la música.» Os casáis en noviembre, la única semana libre del calendario.', { pa: -8, mo: -11 }, '«Todavía no.» Dos palabras, y volvéis al coche en silencio.'],
  ['Esperar a ganar algo grande', { pa: -4, men: .5 }, 'Vuelve al calcetín. %P encontró el recibo hace semanas, pero no dice nada.'],
  ['Devolverlo', { pa: -8, $: 2500 }, 'La dependienta no hace preguntas. Tú, sí.']]);
E('ro6', { c: s => s.pa && s.pa.st >= 3 && s.age > 25 && !s.f.peque && s.rel.pa > 50, w: 2, cd: 26, sc: 'casa' }, 'Una habitación vacía', '%P mira el cuarto donde guardas las raquetas. «Aquí cabría una cuna.»', [
  ['Decir que sí', { pa: 16, mo: 16, en: -9, f: 'peque', later: ['peque1', 5] }, 'Meses después, una personita de tres kilos te agarra un dedo. Ningún trofeo pesa tanto.'],
  ['Hablarlo tras la próxima temporada', { pa: -8 }, 'La puerta del cuarto se queda entornada.'],
  ['Ser sincer[o|a]: no quieres', .5, { pa: 4, men: .5 }, '%P suspira. «Yo tampoco lo tengo tan claro.» Adoptáis un cactus.', { pa: -26, mo: -5 }, 'Es una de esas conversaciones que cambian el aire de una casa.']]);
E('peque1', { g: 'fijo', sc: 'casa' }, 'Primeros pasos por videollamada', 'Tu peque camina por primera vez. Tú lo ves en una pantalla, en un vestuario, con la conexión entrecortada.', [
  ['Reorganizar el calendario', { mo: 14, pa: 14, en: 8, form: -.5, men: 1, f: 'papaPresente' }, 'Menos torneos, mejor elegidos. Juegas menos y, curiosamente, juegas mejor.'],
  ['Viajar tod[os|as] junt[os|as]', { mo: 11, pa: 8, $: -14000, en: -6 }, 'Tres maletas, un carrito y un peluche que ha visto más países que tú.'],
  ['Seguir: esto dura pocos años', { form: 1.3, pa: -17, mo: -9 }, 'Guardas el vídeo. Lo ves cuarenta veces.']]);
E('peque2', { c: s => s.f.peque && s.t > 40, cd: 24, w: 1.6, sc: 'pista' }, 'Una raqueta más alta que ella', 'Tu peque quiere pelotear contigo. Tienes sesión con tu equipo en diez minutos.', [
  ['Que espere el equipo', { mo: 13, pa: 5, en: 2 }, 'Quince minutos y una única bola por encima de la red. La celebráis como una final.'],
  ['«Después, te lo prometo»', { form: .7, mo: -3 }, 'Después se ha dormido abrazad[o|a] a la raqueta.']]);
E('tenta', { c: s => pa(2)(s) && s.fame > 18, cd: 40, w: 1.3, sc: 'fiesta' }, 'Un número en una servilleta', 'Alguien guapísim[o|a] te ha escrito su teléfono. %P está a seis mil kilómetros.', [
  ['Tirar la servilleta', { men: .4, pa: 3 }, 'Llamas a casa. «¿Pasa algo?» «No. Quería oírte.»'],
  ['Guardarla', .45, { mo: 2 }, 'Aparece en la lavadora dos meses más tarde, ilegible.', { pa: -17 }, '%P la encuentra buscando un cargador.'],
  ['Escribir', .4, { mo: 3, pa: -8, men: -.6, f: 'infiel' }, 'Una noche. Nadie se entera. Tú, sí.', { brk: 1, mo: -17, fame: 9, rep: -9, form: -2, f: 'infiel' }, 'Hay fotos. A %P se las enseña una compañera de trabajo.']]);
E('ro7', { c: s => pa(2)(s) && s.rel.pa > 40, cd: 34, w: 1.5, sc: 'casa' }, 'La gran oportunidad de %P', 'Le ofrecen el trabajo de su vida en otro continente. Justo donde el circuito casi no pasa.', [
  ['Animar{lo|la} a irse', { pa: 16, mo: -3, men: .6 }, 'Compráis dos relojes, uno para cada huso. Aprendéis a dormir a la vez.'],
  ['Pedirle que se quede', .5, { pa: 3, mo: 5 }, 'Se queda. No vuelve a mencionarlo. Tú te acuerdas a menudo.', { brk: 1, mo: -14 }, '«Yo nunca te he pedido que te quedes tú.» No hay respuesta para eso.'],
  ['Cambiar tu base de entrenamiento e ir con {él|ella}', { pa: 24, mo: 10, $: -6000, form: -1.2, hard: 1.5, co: -9 }, 'Nuevas pistas, nuevo idioma, el mismo sofá. A %K no le ha hecho gracia.']]);
E('rofin', { g: 'fijo', sc: 'noche' }, 'Una maleta que no es tuya', 'Llegas de la gira y en el recibidor hay cajas. %P te espera sentad{o|a}. «No es que no te quiera.»', [
  ['Escuchar y dejar{lo|la} ir', { brk: 1, mo: -15, men: 1.2 }, 'Os dais un abrazo larguísimo. El eco del piso tarda meses en irse.'],
  ['Pedir otra oportunidad', s => s.f.infiel ? .15 : .45, { pa: 32, mo: 4, form: -1.5 }, 'Deshace una caja. Solo una. Pero la deshace.', { brk: 1, mo: -20 }, '«Ya van muchas.» La puerta se cierra con muchísimo cuidado.'],
  ['Discutir', { brk: 1, mo: -18, form: -1.5 }, 'Os decís cosas que ninguno pensaba. Las cajas se van igual.']]);
E('rorec', { c: s => solt(s) && s.f.ex && s.t > 30, once: 1, w: 3, sc: 'grada', cand: 'ex' }, 'Fila 3, asiento 12', 'Alguien aplaude de una forma que reconocerías entre miles. Es %P. Hace mucho que no os veis.', [
  ['Bajar a saludar', .6, { meet: 2, mo: 14, pa: 10 }, '«Pasaba por aquí.» Vive a novecientos kilómetros. Volvéis a empezar, con más arrugas y menos prisa.', { mo: 5, men: .6 }, 'Está feliz, con otra vida. Te alegras. Casi del todo.'],
  ['Fingir que no la has visto', { form: -.8, mo: -4 }, 'Fallas tres derechas seguidas. Cuando miras otra vez, el asiento está vacío.'],
  ['Dedicarle un saludo con la raqueta', { mo: 7 }, 'Levanta la mano. Hay historias que caben en un gesto.']]);

/* ───────── FAMILIA ───────── */
E('fa1', { c: s => s.$ < 2500 && s.rank > 200, w: 3, cd: 16, sc: 'casa' }, 'La mesa de la cocina', 'Tus padres han hecho cuentas. No llegan. Aun así te han dejado un sobre junto al desayuno.', [
  ['Aceptarlo', { $: 2800, fam: 4, mo: -5, f: 'debeFam' }, 'Pesa muy poco y muchísimo.'],
  ['Rechazarlo y buscar un trabajo por horas', { $: 1500, en: -14, fam: 9, men: 1 }, 'Por las noches sirves mesas. Un cliente se queja de lo lent[o|a] que eres; te hace gracia, dadas las circunstancias.'],
  ['Montar una colecta en tu barrio', .65, { $: 4000, fame: 4, mo: 8, fam: 3 }, 'La panadera, el quiosquero, tu profesora de tercero. Cosen un parche en tu camiseta con todos los nombres.', { $: 700, mo: -5 }, 'Reúnes lo justo para dos semanas. La vergüenza te dura más.']]);
E('fa2', { c: s => s.f.debeFam && s.$ > 40000, once: 1, w: 7, sc: 'casa' }, 'Devolver el sobre', 'Por fin tienes dinero de verdad. Y una deuda que nadie te ha reclamado nunca.', [
  ['Pagarles la hipoteca', { $p: -.4, fam: 28, mo: 17, f: '-debeFam' }, 'Tu padre sale «a mirar el coche». Tarda veinte minutos en volver, con los ojos rojos.'],
  ['Devolver lo prestado, con intereses', { $: -9000, fam: 11, mo: 7, f: '-debeFam' }, 'En un sobre, junto al desayuno. Se entiende sin palabras.'],
  ['Esperar a estar más seguro', { fam: -5 }, 'Nadie dice nada. Nunca dicen nada.']]);
E('fa3', { cd: 34, sc: 'casa', w: 1.2 }, 'La comida de los domingos', 'Hace cuatro meses que no pisas tu casa. Tu abuela pregunta si te dan de comer por ahí.', [
  ['Ir el domingo', { fam: 14, mo: 10, en: 7 }, 'Tres platos y siesta. Tu abuela cree que juegas al bádminton. No la corriges.'],
  ['Mandar dinero para una comida', { fam: 2, $: -200 }, 'Brindan por ti ante una silla vacía. Te mandan la foto.'],
  ['Dejarlo para después de la gira', { fam: -9, form: .5 }, 'Después de la gira hay otra gira.']]);
E('fa4', { c: s => s.t > 20, once: 1, w: 2, sc: 'hospital' }, 'Una llamada antes del partido', 'Tu abuela está ingresada. Dicen que es estable. Dicen que juegues tranquil[o|a].', [
  ['Coger el primer vuelo', { fam: 22, mo: 2, en: -7, form: -1 }, 'Te ve entrar y pregunta si has ganado. Le dices que sí. Os pasáis la tarde jugando a la brisca.'],
  ['Jugar y volar después', .6, { fam: 5, men: 1.2, en: -9 }, 'Ganas con la cabeza en otra parte. Llegas a tiempo de contárselo.', { fam: 3, mo: -9 }, 'Pierdes sin enterarte del marcador. En el avión, no enciendes la pantalla.'],
  ['Quedarte: es tu trabajo', { fam: -17, form: .8, mo: -7 }, 'Se recupera. Tu madre te cuenta por teléfono lo justo.']]);
E('fa5', { c: s => s.rank < 250 && s.$ > 25000, once: 1, w: 2, sc: 'casa' }, 'Tu prim[o|a] tiene una idea', 'Un bar temático de tenis: «El Tie-Break». Solo necesita que pongas el dinero.', [
  ['Ponerlo', .4, { $: -15000, fam: 7, inv: ['El bar «El Tie-Break»', 15000, .3] }, 'Abre con cola en la puerta. Las tapas se llaman como tus golpes.', { $: -15000, fam: 5, mo: -3 }, 'Cierra en ocho meses. Conservas un taburete.'],
  ['Prestarle una parte', { $: -5000, fam: 5 }, 'Lo monta en pequeño. No te lo devolverá, pero nunca pagarás un café.'],
  ['Negarte', { fam: -8 }, 'La próxima Navidad se sienta en la otra punta.']]);
E('fa6', { c: s => s.rel.fam < 30 && s.t > 24, w: 2.5, cd: 36, sc: 'casa' }, 'Un sitio vacío en la foto', 'Han hecho la foto familiar de cada año. Esta vez nadie te ha preguntado si podías ir.', [
  ['Llamar para pedir perdón', { fam: 20, mo: 6 }, 'Tu madre dice «no seas tont[o|a]» con la voz rota. Quedáis en repetir la foto.'],
  ['Invitarles a tu próximo torneo', { fam: 13, $: -1500, mo: 5 }, 'Tu padre discute con el juez de silla desde la grada. Todo vuelve a su sitio.'],
  ['No decir nada', { fam: -8, mo: -7 }, 'Le das a «me gusta». Es lo más triste que has hecho en semanas.']]);

/* ───────── DINERO, MARCAS E INVERSIONES ───────── */
E('di1', { c: s => s.rank < 420 && !s.f.marca, w: 2.5, cd: 24, sc: 'prensa' }, 'Primer patrocinador', 'Una marca de colchones quiere vestirte. El logotipo es enorme, amarillo y tiene una oveja.', [
  ['Firmar', { spon: 700, fame: 3, f: 'marca' }, 'Te llaman «La Oveja» en tres torneos. Pagan puntuales, eso sí.'],
  ['Negociar', .5, { spon: 1100, f: 'marca' }, 'Más dinero y la oveja, más pequeña. Una victoria total.', { mo: -2 }, 'Fichan a otr[o|a]. Le queda bien la oveja.'],
  ['Esperar algo mejor', { men: .3 }, 'Sigues con tu camiseta lisa. Al menos no bala.']]);
E('di2', { c: s => s.rank < 60, w: 2.5, cd: 26, sc: 'prensa' }, 'El contrato gordo', 'Una marca deportiva global quiere tu cara en fachadas de quince pisos. También quiere treinta días de tu agenda al año.', [
  ['Firmar todo', { spon: 26000, fame: 14, en: -9, mo: -3, f: 'marca' }, 'Te ves enorme en una fachada. Tienes un grano retocado que tú sabes dónde estaba.'],
  ['Menos dinero, menos días', { spon: 14000, fame: 7, f: 'marca' }, 'Tu agente sufre. Tú duermes en tu cama seis noches más.'],
  ['Elegir una marca pequeña que te gusta', { spon: 6000, rep: 6, mo: 5, f: 'marca' }, 'Diseñas tú la camiseta. Se agota en una tarde.'],
  ['No firmar con nadie', { men: .8, fame: -2 }, 'Juegas con camiseta blanca. Alguien escribe un artículo precioso sobre ello.']]);
E('di3', { c: s => s.$ > 30000 && ad(s), w: 1.8, cd: 14, sc: 'prensa' }, 'Dinero parado', 'Tu gestor te enseña tres carpetas. «El dinero que no se mueve, se duerme», dice, encantado con su frase.', [
  ['Comprar un piso en %M', { $p: -.45, inv: ['Un piso en %M', .45, .09] }, 'Dos habitaciones y mucha luz. Lo alquilas a una pareja de estudiantes.'],
  ['Entrar en una empresa tecnológica', { $p: -.3, inv: ['Una empresa tecnológica', .3, 'r'] }, 'La oficina tiene futbolín y ningún cliente. Los fundadores te hablan de «escala».'],
  ['Montar una escuela de tenis en tu barrio', { $p: -.35, rep: 7, mo: 7, inv: ['Tu escuela de tenis', .35, .05], f: 'escuela' }, 'Cuatro pistas donde había un descampado. El primer día se presentan ciento doce niñ[os|as].'],
  ['Dejarlo dormir', { mo: 1 }, 'Una cuenta de ahorro. El gestor suspira con todo el cuerpo.']]);
E('di4', { c: s => s.$ > 90000 && ad(s), once: 1, w: 2, sc: 'noche' }, 'Los números no cuadran', 'Repasas las cuentas en una noche de insomnio. Tu gestor lleva meses cobrándote cosas que no existen.', [
  ['Denunciarlo', .6, { $p: -.05, men: .7, mo: -2 }, 'Recuperas casi todo tras un año de abogados.', { $p: -.18, mo: -6 }, 'Se ha ido a un país con playa y sin extradición.'],
  ['Encararte y pactar', { $p: -.1 }, 'Devuelve una parte y firma que nunca pasó nada.'],
  ['Aprender a llevarlo tú', { $p: -.12, men: 1, en: -5, f: 'listoDinero' }, 'Pierdes algo de dinero y ganas un curso intensivo de contabilidad.']]);
E('di5', { c: s => s.$ > 150000 && ad(s), once: 1, w: 2, sc: 'viaje' }, 'El coche', 'Rojo. Ruidoso. Absurdo. Está en el escaparate y tiene tu nombre, metafóricamente.', [
  ['Comprarlo', { $: -95000, mo: 9, fame: 5, fam: -3 }, 'Lo conduces once días al año. Los once sonríes.'],
  ['Comprarle uno a tus padres', { $: -28000, fam: 17, mo: 10 }, 'Uno familiar, gris, con mucho maletero. Tu padre lo lava cada sábado.'],
  ['Seguir con tu utilitario', { men: .5 }, 'Tiene una bola de tenis en el enganche del remolque. Con eso basta.']]);
E('exhib', { c: s => s.fame > 22 || s.rank < 70, cd: 18, w: 1.4, sc: 'pista' }, 'Una exhibición muy bien pagada', 'Dos partidos sin puntos en un país lejano. Pagan más que muchos títulos. Tu cuerpo pedía vacaciones.', [
  ['Ir', { $: s => s.rank < 20 ? 180000 : 30000, en: -16, load: 9, fame: 3 }, 'Palmeras, humo de colores y un trofeo con forma de camello. El ingreso llega el lunes.'],
  ['Quedarte a descansar', { en: 14, mo: 5, load: -10 }, 'Pijama y series. Tu agente te manda la foto del camello.'],
  ['Ir, pero donar la mitad', { $: s => s.rank < 20 ? 90000 : 15000, en: -15, rep: 11, load: 8, fame: 5 }, 'Con lo tuyo se arregla el tejado de un colegio. El camello, para la clase de tercero.']]);
E('banca', { c: s => s.$ < 0, w: 14, cd: 5, sc: 'casa' }, 'Números rojos', 'La tarjeta no pasa en el supermercado. Detrás de ti, la cola carraspea.', [
  ['Dar clases en un club de urbanización', { $: 3800, en: -17, mo: -4 }, 'Un señor de sesenta años te corrige la empuñadura. Sonríes y cobras.'],
  ['Pedir un préstamo', { $: 6500, mo: -5, spon: -180 }, 'La directora del banco te pide un autógrafo y un aval.'],
  ['Vender cosas', .6, { $: 2600, mo: -3 }, 'Tu primera raqueta buena la compra un coleccionista. Promete cuidarla.', { $: 900, mo: -6 }, 'Regatean hasta por las muñequeras.']]);

/* ───────── ENTRENADOR Y EQUIPO ───────── */
const hc = s => !!s.coach;
E('co1', { c: hc, cd: 22, w: 1.6 }, 'La pizarra de %K', '%K quiere cambiarte el saque desde cero. Serán meses de jugar peor antes de jugar mejor. O eso dice.', [
  ['Confiar', s => .45 + s.coach.q * .08, { saq: 3.2, form: -2, co: 9 }, 'Dos meses de dobles faltas y, un martes cualquiera, algo encaja.', { saq: -.8, form: -3, co: -7 }, 'Ya no sabes ni cómo sacabas antes.'],
  ['Cambiar solo un detalle', { saq: 1, co: 1 }, 'La posición del pie. Tres centímetros que valen su peso en aces.'],
  ['Negarte', { co: -11, men: .4 }, '«Tú mandas.» Lo dice como quien cierra una puerta.']]);
E('co2', { c: hc, cd: 24, w: 1.5, sc: 'hotel' }, 'Un grito en el pasillo', 'Tras una derrota, %K te ha dicho delante de todos que juegas con miedo.', [
  ['Darle la razón', { men: 1.6, co: 7, mo: -4 }, 'Duele porque es verdad. Al día siguiente trabajáis en eso, sin público.'],
  ['Exigirle respeto', .6, { co: 5, men: .8, mo: 3 }, 'Se disculpa. A la mañana siguiente aparece con churros.', { co: -15 }, '«Si quieres un amigo, cómprate un perro.»'],
  ['Marcharte dando un portazo', { co: -13, mo: 2, form: -.6 }, 'El portazo queda muy bien. La semana, regular.']]);
E('co3', { c: s => s.coach && s.rel.co < 28, w: 5, cd: 14, sc: 'hotel' }, 'Se acabó la química', '%K y tú ya solo os habláis para decir la hora del entrenamiento.', [
  ['Romper', { coachOut: 1, mo: 6 }, 'Un apretón de manos y un «gracias». Por la tarde entrenas sol[o|a], con música.'],
  ['Irte de viaje con ~él|ella~ dos días, sin raquetas', { co: 26, mo: 5, $: -500 }, 'Resulta que le gusta pescar. Resulta que a ti también.'],
  ['Aguantar hasta final de año', { co: -4, mo: -7 }, 'Los desayunos son un ejercicio de meditación.']]);
E('co4', { c: s => s.coach && s.rank < 80 && s.rel.co > 40, once: 1, w: 2 }, 'Otro equipo quiere a %K', 'Le ofrecen el doble por irse con un[|a] rival direct[o|a].', [
  ['Igualar la oferta', { coachRaise: 1.6, co: 14 }, 'Se queda. Hace como que se lo estaba pensando, pero ya había rechazado.'],
  ['Hablarle de lo que habéis construido', s => s.rel.co / 110, { co: 16, mo: 7 }, 'Saca del bolsillo una foto de vuestro primer torneo. No hay más que hablar.', { coachOut: 1, mo: -11 }, '«El dinero también construye.» Se va el lunes.'],
  ['Dejar~lo|la~ marchar', { coachOut: 1, rep: 3 }, 'Os despedís bien. Le tendrás enfrente el mes que viene.']]);
E('co5', { c: hc, cd: 30, w: 1.2, sc: 'gym' }, 'Datos', 'Un analista te ofrece un informe con 14.000 golpes tuyos. Dice que tu revés cruzado te está costando partidos.', [
  ['Pagarlo y estudiarlo', { $: -1500, res: 1.8, fon: .8 }, 'Doscientas páginas. En la 143 hay una frase que te cambia el resto a segundos saques.'],
  ['Fiarte de tu instinto', { mo: 3, men: .3 }, 'La pelota no sabe leer gráficos.'],
  ['Pedirle los datos de tus rivales', { $: -2200, form: 2 }, 'De pronto sabes hacia dónde sacará todo el mundo cuando tiemble.']]);
E('psi', { cd: 40, w: 1.3, sc: 'hotel' }, 'La bola que no quieres golpear', 'En los puntos importantes el brazo te pesa una tonelada. Te recomiendan una psicóloga deportiva.', [
  ['Ir', { men: 3, $: -500, mo: 4 }, '«¿Qué pasa si fallas?» «Que pierdo.» «¿Y luego?» Tardas una sesión entera en contestar.'],
  ['Trabajarlo con respiración y libreta', { men: 1.4 }, 'Cuatro segundos dentro, seis fuera. Lo haces hasta en la cola del pan.'],
  ['No contárselo a nadie', { mo: -5, men: -.3 }, 'Lo gestionas a tu manera, es decir, no lo gestionas.']]);

/* ───────── CUERPO ───────── */
const partes = ['el hombro', 'la rodilla', 'la muñeca', 'la espalda', 'el tobillo', 'el abductor'];
E('les1', { g: 'les', sc: 'hospital' }, 'Un pinchazo', 'Algo no va bien. La resonancia confirma una lesión leve. El calendario no tiene compasión.', [
  ['Parar hasta estar bien', { out: 1, load: -45, mo: -4 }, 'Unas semanas de piscina y paciencia.'],
  ['Infiltrarte y jugar', .5, { load: 12, men: .6 }, 'Aguanta. No preguntes cómo.', { out: 4, load: -30, mo: -12, fis: -1.5 }, 'Lo leve deja de ser leve en el segundo set.'],
  ['Buscar otra opinión', .6, { load: -30, $: -900, en: 5 }, 'Era la zapatilla. Una plantilla, y a correr.', { out: 2, load: -40, $: -900 }, 'La segunda opinión es igual que la primera, pero más cara.']]);
E('les2', { g: 'les', sc: 'hospital' }, 'Ha sonado mal', 'Te has quedado en el suelo. El médico habla de meses. Hay dos caminos y ninguno es corto.', [
  ['Operarte', .75, { out: 6, load: -80, $: -4000, mo: -9, fis: -1 }, 'Todo sale bien. La cicatriz parece una sonrisa pequeña.', { out: 9, load: -80, $: -6000, mo: -16, fis: -3 }, 'Hay complicaciones. Aprendes el nombre de todos los enfermeros.'],
  ['Rehabilitación sin cirugía', .5, { out: 4, load: -60, mo: -6 }, 'Te lo tomas como un trabajo. Funciona.', { out: 8, load: -50, mo: -15, fis: -2 }, 'A los tres meses vuelve a fallar. Perdiste el tiempo que intentabas ganar.'],
  ['Una clínica experimental', .4, { out: 3, load: -70, $: -12000, fis: 1 }, 'Máquinas con lucecitas y un doctor con coleta. Contra todo pronóstico, vuelas.', { out: 7, load: -50, $: -12000, mo: -13, fis: -2 }, 'Lo único que se experimentó fue tu cuenta corriente.']]);
E('cue1', { c: s => s.load > 45, w: 3, cd: 8, sc: 'gym' }, 'El cuerpo manda un aviso', 'Te levantas y tardas diez minutos en poder atarte las zapatillas.', [
  ['Contárselo a tu equipo y bajar carga', { load: -28, en: 11, form: -.4 }, 'Hielo, masaje y dos días de paseos. Te sientes diez años más joven, o al menos dos.'],
  ['Calentar mejor y seguir', { load: 9, men: .3 }, 'Media hora extra de gomas. El dolor se va. Se va a otro sitio.'],
  ['Unas pastillas y nada más', .5, { load: 16, form: .6 }, 'Esta semana, ni te enteras.', { load: 24, en: -7, mo: -3 }, 'El estómago se suma a la lista de quejas.']]);
E('cue2', { c: s => s.en < 32, w: 4, cd: 8, sc: 'hotel' }, 'Vací[o|a]', 'Te has quedado dormid[o|a] en el banquillo durante un entrenamiento. No es una forma de hablar.', [
  ['Cancelar lo de esta semana', { en: 28, mo: 4, $: -200 }, 'Diecinueve horas seguidas durmiendo. Te despiertas sin saber en qué país estás, y te da igual.'],
  ['Café y seguir', { en: -8, load: 9, form: -.8 }, 'Tus piernas envían un escrito de protesta.'],
  ['Cambiar la alimentación', { en: 12, fis: .8, $: -250 }, 'Descubres que no todo lo que sale de una máquina expendedora es comida.']]);
E('cue3', { cd: 45, c: s => s.t > 6, sc: 'gym' }, 'Un preparador con ideas raras', 'Propone boxeo, ballet y subir escaleras con una mochila llena de arroz.', [
  ['Probarlo todo', { fis: 2.4, en: -8, load: 8, mo: 3 }, 'En ballet eres un desastre con mucha voluntad. En pista, llegas a bolas a las que no llegabas.'],
  ['Solo el ballet', { fis: 1.3, clay: .8, mo: 4 }, 'Tu deslizamiento en tierra se vuelve casi elegante.'],
  ['Pesas, como toda la vida', { fis: 1.2, load: 4 }, 'Hierro arriba, hierro abajo.']]);
E('burn', { c: s => s.mo < 28, w: 7, cd: 14, sc: 'noche' }, 'No quieres ir a entrenar', 'No es pereza. Es que ves la bolsa junto a la puerta y se te cierra el pecho.', [
  ['Parar un mes entero', { out: 1, mo: 30, en: 25, load: -30 }, 'Cocinas, caminas, lloras un poco, te ríes. Un día coges la raqueta para matar una mosca y no la sueltas.'],
  ['Contarlo en público', { mo: 17, rep: 11, fame: 7, men: 1.5 }, 'Lo escribes de noche y lo publicas sin releer. Te contestan miles de personas. Varias son rivales.'],
  ['Hablar con una profesional', { mo: 18, men: 2, $: -600 }, 'No lo arregla en un día. Pero vuelves el jueves, y el jueves siguiente.'],
  ['Apretar los dientes', { mo: -8, form: -1, men: .3 }, 'Entrenas. Compites. Sonríes en las fotos.']]);

/* ───────── FAMA ───────── */
E('fam1', { c: s => s.fame > 15, cd: 26, sc: 'prensa' }, 'Un documental sobre ti', 'Quieren grabarte un año: vestuario, casa, derrotas. Sobre todo derrotas.', [
  ['Aceptar sin filtros', .55, { fame: 15, $: 25000, rep: 5, en: -6 }, 'La escena en que pierdes y friegas los platos en silencio se convierte en tu imagen más querida.', { fame: 13, $: 25000, pa: -10, mo: -7 }, 'En la edición pareces otra persona. Una que no te cae bien.'],
  ['Aceptar con derecho a veto', { fame: 6, $: 12000 }, 'Un producto correcto. Tu madre lo ve dos veces.'],
  ['Rechazarlo', { men: .6, mo: 3 }, 'Friegas los platos en silencio. Solo tú lo sabes, y está bien.']]);
E('fam2', { c: s => s.fame > 25, cd: 28, sc: 'casa' }, 'Comentarios, 3.482', 'Has perdido y alguien ha apostado su sueldo por ti. Te lo hace saber. Él y mil más.', [
  ['Leerlos todos', { mo: -12, form: -.8, men: .3 }, 'A las tres de la madrugada discutes mentalmente con un perfil sin foto.'],
  ['Dejar que las redes las lleve otra persona', { mo: 5, men: .8, $: -400 }, 'El móvil pesa menos. Literalmente te lo parece.'],
  ['Publicar los peores mensajes', { fame: 7, rep: 6, mo: 2 }, 'Se abre un debate enorme. Tres casas de apuestas emiten comunicados sentidísimos.']]);
E('fam3', { c: s => s.fame > 30, once: 1, w: 2, sc: 'casa' }, 'Te han dedicado un mural', 'Está en la pared del colegio donde estudiaste. Te han dibujado con seis dedos.', [
  ['Ir a hacerte la foto', { mo: 9, fame: 5, fam: 4 }, 'Levantas seis dedos para la cámara, uno prestado.'],
  ['Pintar un trozo con l[os|as] niñ[os|as]', { mo: 14, rep: 7, en: -3 }, 'Añadís un perro, un dragón y a la directora. Mejora bastante.']]);
E('fam4', { c: s => s.fame > 35 && ad(s), cd: 34, sc: 'fiesta' }, 'Alfombra roja', 'Gala, esmoquin o vestido, y una mesa entre un actor y un astronauta. Es en plena semana de preparación.', [
  ['Ir y disfrutar', { mo: 8, fame: 8, en: -11, form: -.6 }, 'El astronauta te cuenta que en el espacio nadie puede sacar bien.'],
  ['Ir, saludar y desaparecer', { fame: 4, en: -5 }, 'Cuarenta minutos. Tu coche espera con el motor en marcha.'],
  ['Mandar un vídeo desde la pista', { form: .8, fame: 1 }, 'Sudad[o|a], despeinad[o|a], sincer[o|a]. Aplauden más que a los presentes.']]);

/* ───────── PAÍS ───────── */
E('pais1', { c: s => s.rank < 140, cd: 12, w: 2, sc: 'grada' }, 'La selección te llama', 'La copa por países. Sin apenas dinero, sin puntos y con el himno sonando en un pabellón abarrotado.', [
  ['Ir', s => .3 + Math.max(0, (140 - s.rank)) / 280, { mo: 14, fame: 8, rep: 6, en: -9, form: 1.3, cnt: 'copa' }, 'Ganas el punto decisivo y acabas debajo de una montaña de compañer[os|as].', { mo: -2, fame: 3, rep: 5, en: -10, men: 1 }, 'Pierdes el punto decisivo. El equipo entero te lleva a cenar y nadie habla del partido.'],
  ['Renunciar para cuidar tu calendario', { en: 9, rep: -9, fame: -2 }, 'Un comunicado correcto. Los comentarios, menos.'],
  ['Ir solo como apoyo', { mo: 5, rep: 4, am: 3 }, 'Llevas toallas, gritas y pierdes la voz. Lo pasas en grande.']]);
E('pais2', { c: s => s.rank < 70 && s.season % 4 === 1, cd: 40, w: 7, sc: 'grada' }, 'Los Juegos', 'Una villa llena de atletas, camas pequeñas y cola para el comedor. Jugarás por %Y.', [
  ['Vivirlo todo: villa, desfile y amig[os|as]', s => .1 + Math.max(0, (70 - s.rank)) / 230, { mo: 22, fame: 14, en: -11, f: 'oro', cnt: 'oros' }, 'Te emocionas en el desfile, intercambias pines con una haltera… y ganas la medalla de oro. No la sueltas ni para dormir.', { mo: 15, fame: 4, en: -11 }, 'Sin medalla. Con doscientos pines y una amistad con el equipo de lucha.'],
  ['Hotel aparte y concentración', s => .13 + Math.max(0, (70 - s.rank)) / 190, { mo: 15, fame: 14, en: -8, f: 'oro', cnt: 'oros' }, 'Oro. En el podio notas que no conoces a nadie en la grada de tu delegación.', { mo: -8, en: -8 }, 'Caes en cuartos y ves el desfile por la tele.'],
  ['No ir', { en: 13, rep: -9, fame: -4 }, 'Descansas. Tu abuela te pregunta si estabas mal[o|a].']]);

/* ───────── VETERANÍA ───────── */
E('vet1', { c: s => s.age > 28 && s.rank < 200, once: 1, w: 3 }, 'El póster', 'Tu rival de mañana, diecinueve años, te confiesa que tenía un póster tuyo en su cuarto.', [
  ['Contárselo a todo el mundo riéndote', { mo: 7, am: 2 }, 'Te firmas el póster a ti mism[o|a]. Se lo regalas.'],
  ['Usarlo: sabe que te admira', { form: 1.2, men: .4 }, 'Lo miras fijamente en el sorteo. Traga saliva.'],
  ['Ofrecerte a entrenar con [él|ella]', { rep: 7, res: .7, f: 'pupilo' }, 'Corre como tú corrías. Falla como tú fallabas.']]);
E('vet2', { c: s => s.f.pupilo && s.age > 30, once: 1, w: 4 }, 'Tu pupil[o|a] te ha ganado', 'En los entrenamientos ya no puedes con [él|ella]. Hoy ha dejado de disimularlo.', [
  ['Alegrarte', { mo: 9, men: 1.2, f: 'maestro' }, 'Descubres que se puede ganar de otra manera.'],
  ['Pedirle la revancha', .4, { form: 2, mo: 8, load: 8 }, '7-6 en el tercero. Te tiras al suelo como si fuera la final del mundo.', { load: 14, mo: -4 }, 'Tampoco hoy. El hielo dura toda la tarde.']]);
E('vet3', { c: s => s.age > 29, cd: 24, w: 2, sc: 'gym' }, 'Reinventarse', 'Las piernas llegan medio paso tarde. O cambias tu juego, o el juego te cambia a ti.', [
  ['Acortar los puntos: saque y red', { saq: 2.6, grass: 1.5, fis: -.4 }, 'Aprendes a volear a la edad en que otros aprenden a hacer barbacoas.'],
  ['Jugar con la cabeza', { men: 2.4, res: 1.4 }, 'Menos fuerza, más mala idea. Los jóvenes salen de la pista rascándose la cabeza.'],
  ['Entrenar el doble', .4, { fis: 2, load: 16 }, 'Durante unos meses, el tiempo se para.', { load: 28, en: -11 }, 'El tiempo no negocia.']]);
E('vet4', { c: s => s.age > 31, once: 1, w: 3, sc: 'prensa' }, '«¿Cuándo te retiras?»', 'Es la cuarta vez que te lo preguntan esta semana. Hoy lo ha hecho hasta el taxista.', [
  ['«Cuando deje de divertirme»', { mo: 7, men: 1 }, 'Lo dices para salir del paso y descubres que es verdad.'],
  ['«Cuando me gane alguien»', { fame: 4, form: .6 }, 'Risas. Mañana alguien intentará tomarte la palabra.'],
  ['Anunciar que será tu último año', { fame: 12, mo: 9, f: 'ultimo' }, 'Cada torneo se vuelve una despedida. Ovaciones, vídeos, flores. Juegas ligero.']]);
E('vet5', { c: s => s.age > 32 && s.rank < 300, cd: 30, sc: 'cita' }, 'Una silla en la tele', 'Te ofrecen comentar los grandes torneos. Tendrías que saltarte alguno como jugador[|a].', [
  ['Probar un torneo', { $: 20000, fame: 5, mo: 5, f: 'tele' }, 'Se te da bien explicar por qué alguien falla. Has investigado mucho sobre el tema.'],
  ['Todavía no', { form: .7, men: .5 }, 'Todavía juegas. Te gusta cómo suena esa frase.']]);

/* ───────── RAREZAS ───────── */
E('ra1', { cd: 90, sc: 'viaje' }, 'Maletas perdidas', 'Tus raquetas están en otro continente. Juegas mañana.', [
  ['Pedir prestadas a un[|a] rival', { rep: 4, mo: 3, form: -.6, am: 2 }, 'Te deja dos y un consejo. Ese gesto se queda contigo.'],
  ['Comprar en la tienda del pueblo', .5, { $: -250, mo: 5, form: .4 }, 'Modelo juvenil, rosa. Ganas con ella. La enmarcarás.', { $: -250, form: -1.6 }, 'Suena a lata.'],
  ['Montar un escándalo en el aeropuerto', .5, { rep: -3, form: .3 }, 'Aparecen en dos horas. Hay quien dice que estaban allí todo el tiempo.', { rep: -6, fame: 3, mo: -5 }, 'Alguien graba. Las maletas llegan el domingo.']]);
E('ra2', { cd: 90, c: s => s.rank > 80 }, 'El campeón del pueblo', 'Un señor de setenta años te reta a un set en la pista municipal. Todo el bar ha bajado a mirar.', [
  ['Jugar en serio', { fame: 2, rep: -3, fon: .3 }, '6-0. Un silencio espeso. Alguien tose.'],
  ['Hacerlo emocionante', { mo: 10, rep: 5, fam: 1 }, 'Pierdes 7-6 y el pueblo entero te invita a cenar. Tiene un revés cortado que te llevas apuntado.'],
  ['Pedirle que te enseñe su dejada', { res: 1.3, clay: .8, mo: 6 }, 'Lleva cincuenta años ganando con ella. Ahora la tienes tú.']]);
E('ra3', { cd: 90, c: s => s.rank < 300, sc: 'noche' }, 'Alguien te sigue', 'El mismo coche, tres noches. Te bajas y es un chaval de quince años con una libreta: apunta todos tus golpes.', [
  ['Llevarlo a cenar pizza y hablar', { mo: 9, res: 1, rep: 4 }, 'Sabe más de tu tenis que tú. En la página 40 pone: «Cuando duda, mira al suelo».'],
  ['Decirle que se vaya a casa', { }, 'Se va. La libreta queda olvidada en el capó.']]);
E('ra4', { cd: 90, sc: 'pista' }, 'Pista nueva, tierra vieja', 'Tu club va a cubrir de cemento la última pista de tierra. Fue donde aprendiste.', [
  ['Encabezar la protesta', { rep: 7, clay: 1.6, en: -5, mo: 6, fam: 3 }, 'Se salva por dos votos. Ahora lleva una placa con el nombre del jardinero.'],
  ['Aprovechar para entrenar en la dura nueva', { hard: 2.2, form: .5 }, 'Rápida, limpia, sin alma. Tu saque la adora.'],
  ['Guardar un bote de arena', { mo: 4, men: .3 }, 'Viaja contigo. En las aduanas cuesta explicarlo.']]);
E('ra5', { cd: 90, c: s => s.rank < 500, sc: 'casa' }, 'La novela', 'Alguien ha escrito una novela con un[|a] tenista clavad[o|a] a ti. Al final, pierde.', [
  ['Leerla', { men: 1.2, mo: 2 }, 'Pierde la final, sí. Pero en la última página se va a la playa, y es feliz.'],
  ['Invitar a quien la escribió a un torneo', { mo: 6, fame: 4 }, 'Se marea en la grada, toma notas y te pide permiso para cambiar el final.'],
  ['Demandar', .4, { $: 6000, rep: -5 }, 'Ganas. La novela se agota gracias a ti.', { $: -4000, rep: -6 }, 'Pierdes. Como en la novela.']]);
E('ra6', { cd: 60, sc: 'pista', c: s => s.t > 5 }, 'Madrugada en la pista', 'No puedes dormir y el club está abierto. Hay una máquina lanzabolas y una luna enorme.', [
  ['Sacar hasta que amanezca', { saq: 1.8, en: -9 }, 'Cuatro cestas. A las seis, el saque y el sol salen a la vez.'],
  ['Tumbarte en medio de la pista', { mo: 8, men: .7 }, 'Desde aquí abajo, las líneas no dan ningún miedo.'],
  ['Escribir a %F', { am: 6, mo: 5 }, '«¿Despiert[o|a]?» «Siempre.» Habláis de todo menos de tenis.']]);
E('ra7', { cd: 70, sc: 'viaje', c: s => s.rank < 800 }, 'Dos ofertas de base', 'Puedes pasar los próximos meses entrenando en un sitio u otro. Cambian la luz, la bola y el suelo.', [
  ['Un club de hierba, con lluvia y té', { grass: 3, saq: .8, mo: -1 }, 'Resbalas, te mojas y descubres el placer de una bola que no bota.'],
  ['Una academia de tierra en el sur', { clay: 3, fis: .8, en: -3 }, 'Las zapatillas quedan naranjas para siempre.'],
  ['Un pabellón del norte', { ind: 3, saq: .6 }, 'Sin viento, sin sol, sin excusas.'],
  ['Pista dura junto a la playa', { hard: 3, mo: 3 }, 'Bote perfecto y rodillas pidiendo vacaciones.']]);

/* ───────── PRETEMPORADA ───────── */
E('pre1', { g: 'pre', cd: 0, sc: 'gym' }, 'Noviembre sin público', 'Pretemporada. Unas semanas para construir lo que luego nadie verá. ¿En qué te vas a centrar?', [
  ['Físico: correr hasta odiarlo', { fis: 2.4, en: -12, load: 6, foc: 'fis' }, 'Cuestas, arena, series. Vomitas un martes. El viernes repites.'],
  ['Saque', { saq: 2.6, en: -7, foc: 'saq' }, 'Doscientos al día. Sueñas con el lanzamiento de bola.'],
  ['Derecha y revés', { fon: 2.4, en: -8, foc: 'fon' }, 'Cestas y cestas. El sonido se va limpiando.'],
  ['Restar mejor', { res: 2.6, en: -6, foc: 'res' }, 'Te sacan desde dentro de la pista. Empiezas a ver la bola antes.'],
  ['La cabeza', { men: 2.6, foc: 'men', en: 2 }, 'Lecturas, silencio y partidos de entrenamiento en los que siempre empiezas perdiendo.']]);
E('pre2', { g: 'pre2', cd: 24, sc: 'playa' }, 'Dos semanas libres', 'El único hueco del año sin torneos. Tu cuerpo y tu gente tienen opiniones distintas.', [
  ['Viaje con quien más quieres', { mo: 15, en: 15, fam: 5, pa: 11, $: -1200 }, 'Fotos borrosas y risas. Nadie menciona la palabra «ranking».'],
  ['Empezar antes que l[os|as] demás', { fis: 1.2, fon: 1, en: -7, mo: -5, load: 8 }, 'Pistas vacías y vaho en la boca. Te sientes a la vez list[o|a] y un poco triste.'],
  ['Volver a casa y no hacer planes', { fam: 12, mo: 10, en: 20 }, 'Pijama hasta mediodía. Ayudas a tu padre a arreglar una estantería. Queda torcida.']]);
E('pre3', { g: 'pre2', cd: 24, sc: 'pista', c: s => s.rank < 600 }, 'El plan del año', 'Toca decidir cómo encaras la temporada.', [
  ['Jugar mucho', { form: 1, load: 10, mo: 2, f: ['muchos', '-pocos'] }, 'El calendario parece un mapa de metro.'],
  ['Pocos torneos y bien elegidos', { en: 13, load: -14, men: .6, f: ['pocos', '-muchos'] }, 'Hay huecos en blanco en la agenda. Da vértigo y gusto.'],
  ['Decidir sobre la marcha', { mo: 4, f: ['-pocos', '-muchos'] }, 'Tu equipo se lleva las manos a la cabeza. Tú silbas.']]);
E('pre4', { g: 'pre2', cd: 36, sc: 'gym', c: s => s.rank < 500 }, 'Un cambio en tu juego', 'Alguien de confianza te dice que eres previsible. Que si quieres subir otro escalón necesitas un golpe nuevo.', [
  ['La dejada', { res: 1.4, clay: 1.8 }, 'Al principio van a la red. Luego, a la desesperación ajena.'],
  ['El revés cortado', { fon: .8, grass: 2, res: .8 }, 'Bajo, lento, venenoso.'],
  ['Subir a la red', { saq: 1, grass: 1.4, ind: 1.2 }, 'Te pasan veinte veces. A la veintiuna, no.'],
  ['Ninguno: pulir lo que ya tienes', { fon: 1.4, men: .5 }, 'Previsible, sí. También la marea es previsible.']]);

/* ───────── FUERA DE JUEGO ───────── */
E('reh1', { g: 'rehab', cd: 3, sc: 'gym' }, 'Días iguales', 'Goma elástica, bicicleta, hielo. Goma elástica, bicicleta, hielo. El circuito sigue sin ti.', [
  ['Hacer más de lo que te piden', .5, { outd: -1, fis: .8 }, 'El fisio frunce el ceño y firma el alta antes de tiempo.', { outd: 1, load: 14, mo: -6 }, 'Un pinchazo. Un paso atrás.'],
  ['Seguir el plan al milímetro', { fis: .6, men: .5, load: -10 }, 'Taches en el calendario. Uno al día.'],
  ['Aprovechar para vivir un poco', { mo: 14, fam: 6, pa: 8, am: 5 }, 'Cenas entre semana. Cumpleaños. Un concierto. Así que esto era lo que hacían los demás.']]);
E('reh2', { g: 'rehab', cd: 3, sc: 'casa' }, 'La final, desde el sofá', 'Dan por la tele el torneo que ibas a jugar.', [
  ['Verlo con una libreta', { res: 1.4, men: .8 }, 'Llenas doce páginas. Desde el sofá se ve todo clarísimo.'],
  ['Apagar la tele', { mo: 5 }, 'Sales a pasear. Hay un parque precioso a tres calles, y no lo sabías.'],
  ['Comentar el partido en directo en redes', { fame: 6, mo: 5, $: 500 }, 'Tus comentarios tienen más público que la retransmisión.']]);
E('reh3', { g: 'rehab', cd: 3, sc: 'noche' }, '¿Y si no vuelvo?', 'La pregunta llega de noche, como todas las de verdad.', [
  ['Hacer una lista de cosas que te gustan', { mo: 11, men: 1 }, 'Diecisiete. El tenis es la cuarta. Te sorprende y te calma.'],
  ['Llamar a %F', { am: 9, mo: 9 }, '«Vuelves. Y si no, montamos un chiringuito.» Dormís l[os|as] dos mejor.'],
  ['Entrenar con la otra mano', { fon: .9, men: .8, mo: 3 }, 'Parece un juego. En tu vuelta, el revés sale solo.']]);

/* ───────── PREPARACIÓN (se elige una por tramo) ───────── */
// [id, etiqueta, efectos, texto, condición, grupo]
const PREP = [
  ['doble', 'Doble sesión diaria', { fon: 1.5, fis: 1, en: -13, load: 15, mo: -4 }, 'Mañana y tarde. Por la noche, el tenedor pesa.', 0, 'e'],
  ['saque', 'Cestas de saque', { saq: 1.9, en: -6, load: 6 }, 'El hombro caliente y las dianas, cada vez más pequeñas.', 0, 'e'],
  ['resto', 'Restar contra gente que pega muy fuerte', { res: 1.9, en: -6, load: 4 }, 'Aprendes a leer el hombro antes que la bola.', 0, 'e'],
  ['fondo', 'Peloteos largos, sin prisa', { fon: 1.8, en: -7, load: 6 }, 'Cuarenta golpes por punto. Cuarenta y uno. Cuarenta y dos.', 0, 'e'],
  ['gym', 'Gimnasio y cuestas', { fis: 2, en: -9, load: 7 }, 'Las piernas tiemblan al bajar las escaleras. Buena señal.', 0, 'e'],
  ['tierra', 'Entrenar en tierra', { clay: 1.5, fis: .7, en: -6 }, 'Calcetines naranjas y paciencia.', 0, 'e'],
  ['dura', 'Entrenar en pista dura', { hard: 1.5, saq: .6, en: -6, load: 5 }, 'Bote limpio, ritmo alto.', 0, 'e'],
  ['hierba', 'Buscar una pista de hierba', { grass: 1.7, saq: .5, en: -5 }, 'Encuentras una en un club que solo abre en verano. Te dejan las llaves.', 0, 'e'],
  ['cubierta', 'Reservar pista cubierta', { ind: 1.6, saq: .5, en: -5 }, 'Eco, luz blanca y ni una excusa.', 0, 'e'],
  ['video', 'Sesiones de vídeo y táctica', { res: 1.1, men: .9, en: 3 }, 'Pausa. Atrás. Pausa. «¿Ves tu pie?» Lo ves.', 0, 's'],
  ['partidos', 'Partidos de entrenamiento con apuestas de churros', { men: .9, fon: .7, form: .8, mo: 3, en: -6 }, 'Debes once raciones. Compites como si fueran millones.', 0, 's'],
  ['mente', 'Trabajar la concentración', { men: 1.8, mo: 2 }, 'Aprendes a volver al punto. A este, no al anterior.', 0, 's'],
  ['casa', 'Unos días en casa', { mo: 9, en: 15, fam: 7, load: -12, form: -.5 }, 'Tu cama, tu taza, tu gente.', 0, 'd'],
  ['fiesta', 'Salir con l[os|as] amig[os|as]', { mo: 13, en: -7, am: 7, form: -.7, fame: 1 }, 'Una noche se convierte en tres. Vuelves con ojeras y buen humor.', ad, 'd'],
  ['monte', 'Perderte por el monte', { mo: 10, en: 10, fis: .5, load: -9 }, 'Sin cobertura. Un pastor te pregunta a qué te dedicas y no le suena.', 0, 'd'],
  ['cine', 'Pocas horas de pista y mucho cine', { mo: 8, en: 12, load: -10, form: -.3 }, 'Ves nueve películas. En ninguna sale una raqueta.', 0, 'd'],
  ['playa', 'Escapada a la playa', { mo: 11, en: 11, load: -10, $: -350, form: -.6 }, 'Sal en la piel. La raqueta no ha salido de la funda.', 0, 'd'],
  ['pareja', 'Una semana entera con %P', { pa: 15, mo: 11, en: 9, load: -8, form: -.4 }, 'Compra, sofá, sobremesa. Lo extraordinario era esto.', s => s.pa, 'd'],
  ['amigo', 'Entrenar con %F', { am: 9, fon: .8, res: .5, mo: 6, en: -4 }, 'Cada punto acaba en discusión. Cada discusión, en carcajada.', s => s.rel.am > 20, 's'],
  ['masaje', 'Fisio, piscina y estiramientos', { load: -26, en: 9, fis: .3 }, 'Te deshacen un nudo que llevaba contigo desde la adolescencia.', 0, 'd'],
  ['jovenes', 'Entrenar con juveniles', { res: .7, mo: 6, rep: 3, en: -4 }, 'Corren por todo, preguntan por todo. Algo se te pega.', s => s.age > 23, 's'],
  ['redes', 'Grabar vídeos y atender a marcas', { fame: 6, $: s => 400 + s.fame * 60, en: -4, form: -.5 }, 'Doce tomas para un anuncio de yogur. Sigues sin saber si te gusta el yogur.', s => s.fame > 8, 'd']
];

/* ───────── PARTIDOS ───────── */
// Estilos de rival con pista
const STY = {
  canon: ['saca como si la bola le hubiera ofendido', { ataque: -1, paciencia: 1, red: -2, variar: 4, calma: 3, fuego: -1, largo: 4, saque: 1 }],
  muro: ['lo devuelve absolutamente todo', { ataque: 1, paciencia: -4, red: 5, variar: 4, calma: 2, fuego: -3, largo: -4, saque: 3 }],
  volcan: ['tiene un talento enorme y muy poca paciencia', { ataque: 0, paciencia: 5, red: 1, variar: 3, calma: 4, fuego: -2, largo: 3, saque: 0 }],
  toro: ['pega durísimo desde el fondo y no afloja', { ataque: -2, paciencia: 1, red: 2, variar: 5, calma: 1, fuego: 0, largo: -2, saque: 2 }],
  artista: ['tiene una mano prodigiosa y piernas normales', { ataque: 4, paciencia: 1, red: -4, variar: -3, calma: 1, fuego: 2, largo: 5, saque: 2 }],
  joven: ['es muy joven y todavía no sabe tener miedo', { ataque: 0, paciencia: 3, red: 1, variar: 4, calma: 4, fuego: -1, largo: -1, saque: 1 }],
  veter: ['lleva quince años en esto y conoce cada truco', { ataque: 4, paciencia: -1, red: 0, variar: -2, calma: -1, fuego: 3, largo: 5, saque: 2 }]
};
const APT = { // textos según enfoque: [gana, pierde]
  ataque: [['Sueltas el brazo y las líneas te quieren.', 'Dos derechas que levantan a la gente del asiento. Ya no afloja nadie salvo tu rival.', 'Eliges mandar, y mandas.'], ['La valiente se va por un palmo. Y la siguiente.', 'Pegas fuerte. La red también está fuerte.', 'Buscas la línea y encuentras el pasillo.']],
  paciencia: [['Una bola más. Y otra. Al final, quien se cansa no eres tú.', 'Construyes el punto como quien hace una pared. Se estrella contra ella.', 'Esperas, esperas… y el error llega solo.'], ['Esperas el fallo. Lo espera también tu rival, con mejor suerte.', 'Tanta prudencia le deja mandar a placer.', 'Los peloteos eternos no te favorecen hoy.']],
  red: [['Subes sin pensarlo y cierras con una volea que no ensayabas desde juvenil.', 'La red es tuya: tapas todos los ángulos.', 'Le quitas el tiempo. Sin tiempo no hay golpe.'], ['Subes. Te pasa. Subes. Te pasa.', 'El globo cae justo en la línea. Precioso, si no fueras tú quien mira.', 'La volea fácil acaba en la malla.']],
  variar: [['Dejada, globo, cortado. Se le nota en la cara que ya no sabe qué viene.', 'Le rompes el ritmo, que era lo único que tenía.', 'Ninguna bola igual que la anterior. Se desespera.'], ['Tantas ideas que ninguna sale limpia.', 'La dejada se queda corta de verdad: en tu campo.', 'Improvisas tanto que te lías tú.']],
  calma: [['Respiras, botas la bola, vuelves a este punto. Solo a este.', 'El ruido desaparece. Queda la pelota.', 'Juegas el punto decisivo como si fuera un martes cualquiera.'], ['Respiras hondo. El brazo sigue temblando.', 'Tranquilidad total… y la bola, a la red.', 'Quizá demasiada calma: te sorprende dormid[o|a].']],
  fuego: [['Un grito, el puño, la grada en pie. Le pasas por encima.', 'Te enciendes y la pista se le hace pequeñísima.', 'Conviertes el partido en una pelea, y las peleas te gustan.'], ['Te enciendes tanto que te quemas.', 'La rabia pega fuerte y mal.', 'Gritas mucho. Los puntos los gana quien calla.']],
  largo: [['Lo llevas al límite físico. En el último tramo camina; tú corres.', 'Cada punto dura una vida. Las suyas se acaban antes.', 'Le haces correr hasta que las piernas le dicen basta.'], ['Quien acaba con calambres eres tú.', 'Alargas el partido y el partido te alarga a ti.', 'Al final te faltan justo dos pasos.']],
  saque: [['Ace al centro. Ace abierto. Asunto resuelto.', 'Tu primer saque entra cuando más falta hace.', 'Sacas como si nadie mirara.'], ['Doble falta. En el peor momento posible.', 'El primero no entra y el segundo es un regalo.', 'Buscas el ace y encuentras la cinta.']]
};
const MS = [ // escenas: [texto, [[opción, enfoque],...], condición(s,T,opp)]
  ['Un set iguales. %O %E y tú tienes una bola de rotura que huele a partido.', [['Ir a por la línea', 'ataque'], ['Meterla dentro y pelear el punto', 'paciencia'], ['Dejada', 'variar']]],
  ['%O %E. Vais al tie-break y el juez pide silencio tres veces.', [['Confiar en tu saque', 'saque'], ['Un punto cada vez', 'calma'], ['Subir a la red a la primera', 'red']]],
  ['Vas perdiendo. En el cambio de lado, %O sonríe. Sabes que %E.', [['Cambiar todo el plan', 'variar'], ['Levantar a la grada', 'fuego'], ['Alargar cada punto', 'largo']]],
  ['Sacas para ganar el partido. La mano te suda. %O %E.', [['Saque a la derecha, a por todas', 'saque'], ['Segundo saque seguro y a jugar', 'paciencia'], ['Cerrar los ojos un segundo', 'calma']]],
  ['Viento racheado y polvo en los ojos. %O %E, pero hoy nadie controla nada.', [['Bolas al centro y piernas', 'paciencia'], ['Jugar con el viento', 'variar'], ['Acortar los puntos en la red', 'red']]],
  ['%O pide atención médica justo cuando ibas lanzad[o|a]. Todos saben que %E.', [['Seguir moviéndote y sacar en seco', 'calma'], ['Protestar al juez', 'fuego'], ['A la vuelta, hacerle correr', 'largo']]],
  ['El público está entero con %O, que %E. Aplauden tus dobles faltas.', [['Desafiar a la grada', 'fuego'], ['Callarles con golpes ganadores', 'ataque'], ['Aislarte', 'calma']]],
  ['Tercer set. Tres horas. %O %E y tú notas el gemelo a punto de subirse.', [['Puntos cortos, a todo o nada', 'ataque'], ['Aguantar: seguro que está peor', 'largo'], ['Tirar de saque', 'saque']]],
  ['Bola de partido en contra. %O, que %E, se prepara para restar.', [['Saque y volea', 'red'], ['Saque abierto con todo', 'saque'], ['Meterla y correr', 'paciencia']]],
  ['Vas set y rotura arriba, y de pronto dejas de ver la bola. %O %E y huele la sangre.', [['Bajar el ritmo', 'calma'], ['Apretar más aún', 'ataque'], ['Meter variaciones', 'variar']]],
  ['Un canto dudoso te roba el juego. %O %E y ya espera al otro lado.', [['Romper una bola contra la valla y soltarlo', 'fuego'], ['Aceptarlo', 'calma'], ['Responder con derecha a la línea', 'ataque']]],
  ['Pista central, focos, primer punto. %O %E. ¿Cómo sales?', [['Mandando desde el primer golpe', 'ataque'], ['Tanteando', 'paciencia'], ['Subiendo a la red por sorpresa', 'red'], ['Cambiando ritmos', 'variar']]],
  ['Hace 38 grados y la bola vuela. %O %E.', [['Hacerlo largo: tú aguantas', 'largo'], ['Sacar y acabar pronto', 'saque'], ['Buscar la sombra y pensar', 'calma']]],
  ['Llevas toda la semana soñando con este partido. %O %E y no parece impresionad[o|a].', [['Saborear el momento', 'calma'], ['Salir con hambre', 'fuego'], ['Plan estudiado: cambios de altura', 'variar']]],
  ['Cuatro iguales en el último set. %O %E. Resta tú.', [['Jugártela al resto', 'ataque'], ['Devolver alto y profundo', 'paciencia'], ['Restar y subir', 'red']]]
];
const MSC = [ // contra el tramposo
  ['%O, por fin al otro lado de la red. Acaba de cantar fuera una bola buenísima y te guiña un ojo.', [['Mirar a la grada y sonreír', 'calma'], ['Ir a la red a decirle cuatro cosas', 'fuego'], ['Jugar un metro dentro de las líneas y correr más', 'largo']]],
  ['%O tarda cuarenta segundos entre punto y punto, se ata la zapatilla, pide la toalla. Otra vez.', [['Hacer lo mismo', 'variar'], ['No mirarl[o|a]: solo la bola', 'calma'], ['Pegarle a todo en cuanto pueda empezar', 'ataque']]],
  ['Bola de partido. %O levanta la mano justo cuando ibas a sacar. Tercera vez.', [['Sacar igual de fuerte', 'saque'], ['Sacar por abajo', 'variar'], ['Bostezar y volver a empezar', 'calma']]]
];
const MSF = [ // contra la amistad
  ['Al otro lado está %O. Conoce todos tus trucos: los inventasteis junt[os|as].', [['Usar un golpe que no conozca', 'variar'], ['Jugar como si fuera un[|a] desconocid[o|a]', 'calma'], ['Atacarle el revés, que sabes que odia', 'ataque']]],
  ['%O se ha torcido el tobillo, pero no quiere retirarse. Te mira: «Ni se te ocurra tener pena».', [['Hacerle correr', 'largo'], ['Ganar rápido, sin humillar', 'saque'], ['Pelotear como en los entrenamientos', 'paciencia']]]
];
const MSS = [ // contra la estrella
  ['%O. Veinte mil personas. Tu nombre en el marcador junto al suyo, como si fuera normal.', [['Jugar sin respeto', 'ataque'], ['Aguantar el primer vendaval', 'paciencia'], ['Hacer cosas raras', 'variar']]],
  ['%O te ha roto el saque, pero notas algo: respira por la boca.', [['Alargar los puntos', 'largo'], ['Atacar ya, ahora', 'ataque'], ['Dejada y globo', 'variar']]],
  ['Punto larguísimo. %O aplaude con la raqueta. La grada, en pie. Seguís iguales.', [['Devolver el aplauso y sacar', 'calma'], ['Pedir más ruido', 'fuego'], ['Subir a la red', 'red']]]
];
const MSFI = [ // finales
  ['La final. %O %E. El trofeo está sobre una mesita, a doce metros. Procuras no mirarlo.', [['Salir a por todas', 'ataque'], ['Confiar en lo que te ha traído hasta aquí', 'calma'], ['Llevarlo a la guerra física', 'largo'], ['Sorprender con saque y red', 'red']]],
  ['Final, último set. %O %E. Ves a tu gente en la grada tapándose los ojos.', [['Un grito y adelante', 'fuego'], ['Saque, saque y saque', 'saque'], ['Mezclar alturas y efectos', 'variar'], ['No fallar', 'paciencia']]]
];

/* ───────── MUNDO ───────── */
// país: [bandera, nombre, superficie natural, ciudad, nombres él, nombres ella, apellidos]
const PAIS = [
  ['🇪🇸', 'España', 'clay', 'Bilbao', 'Iker Hugo Álvaro Mateo Pablo Unai', 'Lucía Nerea Marta Irene Carla Ane', 'Etxeberria Robles Salvatierra Montes Aguirre Pardo'],
  ['🇦🇷', 'Argentina', 'clay', 'Rosario', 'Bautista Thiago Facundo Joaquín', 'Martina Delfina Julieta Camila', 'Quiroga Bianchi Ledesma Ferreyra'],
  ['🇲🇽', 'México', 'hard', 'Guadalajara', 'Emiliano Santiago Rodrigo Diego', 'Ximena Renata Valeria Regina', 'Villaseñor Cárdenas Olvera Tapia'],
  ['🇨🇴', 'Colombia', 'clay', 'Medellín', 'Samuel Andrés Juanes Felipe', 'Salomé Manuela Daniela Laura', 'Restrepo Zuluaga Arango Mejía'],
  ['🇨🇱', 'Chile', 'clay', 'Valparaíso', 'Vicente Benjamín Lucas Gaspar', 'Antonia Isidora Florencia Emilia', 'Sepúlveda Contreras Araya Bravo'],
  ['🇵🇪', 'Perú', 'clay', 'Lima', 'Renzo Fabrizio Adrián Gael', 'Luana Micaela Ariana Fátima', 'Huamán Salazar Paredes Quispe'],
  ['🇺🇾', 'Uruguay', 'clay', 'Montevideo', 'Agustín Franco Nahuel Bruno', 'Pilar Catalina Agustina Clara', 'Olivera Techera Bentancor Silva'],
  ['🇫🇷', 'Francia', 'ind', 'Lyon', 'Théo Bastien Maxime Loïc', 'Camille Élodie Manon Inès', 'Marchetti Delorme Fabre Rousselin'],
  ['🇮🇹', 'Italia', 'clay', 'Turín', 'Matteo Edoardo Lorenzo Nicolò', 'Giulia Chiara Beatrice Elisa', 'Ferrante Colombo Rinaldi Moretti'],
  ['🇬🇧', 'Reino Unido', 'grass', 'Leeds', 'Oliver Callum Harry Rhys', 'Amelia Poppy Freya Isla', 'Whitmore Ashdown Barclay Hughes'],
  ['🇺🇸', 'Estados Unidos', 'hard', 'Atlanta', 'Tyler Mason Jordan Caleb', 'Harper Madison Ava Riley', 'Caldwell Brooks Hanley Monroe'],
  ['🇦🇺', 'Australia', 'hard', 'Brisbane', 'Jack Lachlan Cooper Finn', 'Matilda Ruby Sienna Zoe', 'McAllister Dunne Hartley Shaw'],
  ['🇩🇪', 'Alemania', 'ind', 'Hamburgo', 'Jonas Moritz Leon Felix', 'Hannah Lena Emilia Johanna', 'Brückner Hoffmann Seidel Krüger'],
  ['🇷🇸', 'Serbia', 'hard', 'Novi Sad', 'Luka Stefan Nemanja Vuk', 'Milica Jovana Teodora Mina', 'Petković Ilić Stanković Marić'],
  ['🇭🇷', 'Croacia', 'hard', 'Split', 'Ante Dino Filip Toni', 'Petra Lana Iva Marta', 'Barić Vuković Knežević Perić'],
  ['🇨🇭', 'Suiza', 'ind', 'Berna', 'Fabian Noah Levin Silvan', 'Livia Noemi Selina Elin', 'Zürcher Ammann Keller Frey'],
  ['🇵🇱', 'Polonia', 'clay', 'Cracovia', 'Kacper Jakub Mikołaj Oskar', 'Zofia Maja Hanna Oliwia', 'Zieliński Wójcik Mazur Dudek'],
  ['🇨🇿', 'Chequia', 'hard', 'Brno', 'Ondřej Vojtěch Matěj Adam', 'Tereza Klára Eliška Nela', 'Dvořák Černý Holub Marek'],
  ['🇯🇵', 'Japón', 'hard', 'Osaka', 'Ren Haruto Sota Kaito', 'Yui Hina Sakura Mei', 'Takahashi Mori Ishida Fujita'],
  ['🇨🇳', 'China', 'hard', 'Chengdu', 'Hao Jun Wei Ming', 'Xin Lan Yue Mei', 'Chen Zhao Liu Sun'],
  ['🇧🇷', 'Brasil', 'clay', 'Curitiba', 'João Caio Rafael Vinícius', 'Beatriz Larissa Isabela Júlia', 'Nogueira Prado Teixeira Moura'],
  ['🇨🇦', 'Canadá', 'hard', 'Quebec', 'Liam Ethan Gabriel Owen', 'Chloé Emma Olivia Sophie', 'Tremblay Fraser Gagnon Reid'],
  ['🇲🇦', 'Marruecos', 'clay', 'Casablanca', 'Yassine Amine Rayan Ilyas', 'Salma Imane Nour Yasmine', 'Benali Tazi Idrissi Alaoui'],
  ['🇿🇦', 'Sudáfrica', 'hard', 'Durban', 'Ethan Sipho Ruan Themba', 'Lerato Anika Naledi Zara', 'Nkosi van Wyk Dlamini Botha']
];
const SUP = { clay: 'tierra batida', hard: 'pista dura', grass: 'hierba', ind: 'pista cubierta' };
const CIU = {
  clay: ['Santa Cruz', 'Córdoba', 'Split', 'Palermo', 'Murcia', 'Braga', 'Lima', 'Asunción', 'Szczecin', 'Casablanca', 'Salzburgo', 'Tucumán'],
  hard: ['Monastir', 'Antalya', 'Sharm el-Sheij', 'Segovia', 'Cancún', 'Bangkok', 'Phoenix', 'Canberra', 'Nagoya', 'Winnipeg', 'Bangalore', 'Tenerife'],
  grass: ['Nottingham', 'Ilkley', 'Surbiton', 'Mildura', 'Róterdam Norte', 'Roehampton'],
  ind: ['Glasgow', 'Orleans', 'Helsinki', 'Coblenza', 'Bratislava', 'Quimper', 'Ortisei', 'Lille', 'Bérgamo']
};
// calendario: [mes, grande, calentamiento del grande, alternativas]
const CAL = [
  ['Enero', ['gs', 'Grand Slam de Melbourne', 'hard'], ['250', 'Adelaida', 'hard'], [['250', 'Auckland', 'hard'], ['250', 'Hong Kong', 'hard']]],
  ['Febrero', ['500', 'Róterdam', 'ind'], ['250', 'Marsella', 'ind'], [['500', 'Río de Janeiro', 'clay'], ['500', 'Dubái', 'hard'], ['250', 'Buenos Aires', 'clay'], ['250', 'Dallas', 'ind']]],
  ['Marzo', ['1000', 'Masters 1000 de Miami', 'hard'], ['1000', 'Masters 1000 del desierto', 'hard'], [['500', 'Acapulco', 'hard'], ['250', 'Santiago', 'clay']]],
  ['Abril', ['1000', 'Masters 1000 de Montecarlo', 'clay'], ['250', 'Marrakech', 'clay'], [['500', 'Barcelona', 'clay'], ['250', 'Houston', 'clay']]],
  ['Mayo', ['1000', 'Masters 1000 de Madrid', 'clay'], ['1000', 'Masters 1000 de Roma', 'clay'], [['250', 'Ginebra', 'clay'], ['250', 'Estoril', 'clay']]],
  ['Junio', ['gs', 'Grand Slam de París', 'clay'], ['250', 'Lyon', 'clay'], [['250', 'Stuttgart', 'grass'], ['250', 'Bolonia', 'clay']]],
  ['Finales de junio', ['500', 'Halle', 'grass'], ['250', 'Mallorca', 'grass'], [['500', 'Queen’s', 'grass'], ['250', 'Eastbourne', 'grass']]],
  ['Julio', ['gs', 'Grand Slam de Londres', 'grass'], ['250', 'Newport', 'grass'], [['500', 'Hamburgo', 'clay'], ['250', 'Bastad', 'clay']]],
  ['Agosto', ['1000', 'Masters 1000 de Canadá', 'hard'], ['1000', 'Masters 1000 de Cincinnati', 'hard'], [['500', 'Washington', 'hard'], ['250', 'Kitzbühel', 'clay']]],
  ['Septiembre', ['gs', 'Grand Slam de Nueva York', 'hard'], ['250', 'Winston-Salem', 'hard'], [['250', 'Chengdu', 'hard'], ['250', 'Metz', 'ind']]],
  ['Octubre', ['1000', 'Masters 1000 de Shanghái', 'hard'], ['500', 'Pekín', 'hard'], [['500', 'Tokio', 'hard'], ['250', 'Estocolmo', 'ind'], ['250', 'Amberes', 'ind']]],
  ['Noviembre', ['1000', 'Masters 1000 de París', 'ind'], ['500', 'Viena', 'ind'], [['500', 'Basilea', 'ind'], ['250', 'Sofía', 'ind']]]
];
const ORIG = [
  ['barrio', 'Las pistas públicas de tu barrio', 'Con una raqueta heredada y un muro que lo devolvía todo.', { $: 3000, men: 3, fis: 2, fam: 8 }],
  ['academia', 'Una academia con mucho nombre', 'Desde los doce, seis horas al día y un uniforme con escudo.', { $: 8000, fon: 3.5, saq: 1.5, mo: -8, fam: -10 }],
  ['familia', 'Una familia de tenistas', 'En casa se hablaba de tenis hasta en Nochebuena.', { $: 14000, res: 3, fame: 5, men: -2 }],
  ['tarde', 'Otro deporte', 'Llegaste al tenis tarde, con las piernas hechas y todo por aprender.', { $: 5000, fis: 5, fon: -2, pot: 2.5, mo: 5 }]
];
if (typeof module !== 'undefined') module.exports = { EV, PREP, STY, APT, MS, MSC, MSF, MSS, MSFI, PAIS, SUP, CIU, CAL, ORIG };
