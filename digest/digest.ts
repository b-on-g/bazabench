namespace $ {

	type Line = Record< string, unknown >

	type Metric = {
		key: string
		title: string
		value: number
		unit: string
		lower: boolean
	}

	type Section = {
		scenario: string
		lines: Line[]
	}

	function get( line: Line | undefined, path: string ): unknown {
		let value: unknown = line
		for( const key of path.split( '.' ) ) {
			if( !value || typeof value !== 'object' ) return undefined
			value = ( value as Record< string, unknown > )[ key ]
		}
		return value
	}

	function num( line: Line | undefined, path: string ) {
		const value = get( line, path )
		return typeof value === 'number' && Number.isFinite( value ) ? value : null
	}

	function show( value: number | null ) {
		if( value === null ) return '?'
		return String( Math.round( value * 10 ) / 10 )
	}

	function median( list: number[] ) {
		if( !list.length ) return null
		const sorted = [ ... list ].sort( ( a, b )=> a - b )
		return sorted[ Math.floor( sorted.length / 2 ) ]
	}

	function host( uri: unknown ) {
		return String( uri ?? '' ).replace( /^\w+:\/\//, '' ).replace( /\/$/, '' )
	}

	function phase( lines: Line[], name: string ) {
		return lines.filter( line => line.phase === name )
	}

	function first( lines: Line[], name: string ) {
		return lines.find( line => line.phase === name )
	}

	function spread( line: Line | undefined, path = '' ) {
		const prefix = path ? path + '.' : ''
		return `медиана ${ show( num( line, prefix + 'median' ) ) } мс, p95 ${ show( num( line, prefix + 'p95' ) ) } мс`
	}

	function split( lines: Line[], scenarios: string[] ) {

		const sections = scenarios.map( scenario => ({ scenario, lines: [] as Line[] }) as Section )
		let current = -1
		let pending = [] as Line[]

		for( const line of lines ) {
			if( line.phase === 'meta' ) continue
			const index = scenarios.indexOf( String( line.scenario ) , current < 0 ? 0 : current )
			if( index > current ) {
				current = index
				sections[ current ].lines.push( ... pending, line )
				pending = []
			} else if( index === current ) {
				sections[ current ].lines.push( ... pending, line )
				pending = []
			} else {
				pending.push( line )
			}
		}

		if( pending.length ) {
			if( current < 0 ) current = 0
			sections[ current ]?.lines.push( ... pending )
		}

		return sections
	}

	function own( scenario: string, lines: Line[] ) {
		return lines.filter( line => line.scenario === scenario )
	}

	function nested( scenario: string, lines: Line[] ) {
		return lines.filter( line => line.scenario !== scenario && line.phase !== 'stats' )
	}

	const briefs: Record< string, ( lines: Line[] )=> string[] > = {

		delivery: lines => {
			const sum = first( lines, 'summary' )
			return [ `Доставка между мастерами: ${ spread( sum ) }.` ]
		},

		catalog: lines => {
			const sum = first( lines, 'summary' )
			return [
				`Каталог, ${ show( num( sum, 'readers' ) ) } читателей, ${ show( num( sum, 'items' ) ) } товаров: первое открытие за ${ show( num( sum, 'open.median' ) ) } мс, правка цены доходит до всех за ${ show( num( sum, 'update.median' ) ) } мс (p95 ${ show( num( sum, 'update.p95' ) ) } мс).`,
			]
		},

		collab: lines => {
			const sum = first( lines, 'summary' )
			const offline = first( lines, 'offline' )
			const consistent = get( offline, 'conflict.consistent' )
			return [
				`Совместная работа, ${ show( num( sum, 'members' ) ) } участников: правки сходятся за ${ show( num( sum, 'converge.median' ) ) } мс (p95 ${ show( num( sum, 'converge.p95' ) ) } мс).`,
				... offline ? [ consistent ? 'Конфликт офлайн-правок разрешился у всех одинаково.' : 'Конфликт офлайн-правок разрешился у участников по-разному.' ] : [],
			]
		},

		monitor: lines => {
			const sum = first( lines, 'summary' )
			const keeps = get( sum, 'keeps_up' ) ? 'успевает' : 'не успевает'
			return [
				`Мониторинг, ${ show( num( sum, 'agents' ) ) } агентов: дашборд видит свежие значения за ${ show( num( sum, 'lag.median' ) ) } мс (p95 ${ show( num( sum, 'lag.p95' ) ) } мс), ${ keeps } за тактом ${ show( num( sum, 'interval' ) ) } мс.`,
			]
		},

		slot: lines => {
			const sum = first( lines, 'summary' )
			const same = get( sum, 'consistent' ) ? 'расписание у всех одинаковое' : 'расписание у клиентов расходится'
			return [
				`Запись на слот, ${ show( num( sum, 'clients' ) ) } клиентов на ${ show( num( sum, 'slots' ) ) } слотов: решение арбитра за ${ show( num( sum, 'decision.median' ) ) } мс (p95 ${ show( num( sum, 'decision.p95' ) ) } мс), занято ${ show( num( sum, 'booked' ) ) }, ${ same }.`,
			]
		},

		failover: lines => {
			const peer = first( lines, 'peer_down' )
			const root = first( lines, 'root_down' )
			const rejoin = first( lines, 'rejoin' )
			const lost = ( num( peer, 'lost' ) ?? 0 ) + ( num( root, 'lost' ) ?? 0 )
			return [
				`Сбой мастера: читатели переключаются за ${ show( num( peer, 'switch.median' ) ) } мс при падении ${ get( peer, 'master' ) ?? '?' } и за ${ show( num( root, 'switch.median' ) ) } мс при падении корня ${ get( root, 'master' ) ?? '?' }, потерь ${ lost }.`,
				... rejoin ? [ get( rejoin, 'lost' )
					? `Вернувшийся корневой мастер остаётся изолированным: новый клиент на нём не получил ${ show( num( rejoin, 'values' ) ) } значений.`
					: `Вернувшийся корневой мастер отдал новому клиенту ${ show( num( rejoin, 'values' ) ) } значений за ${ show( num( rejoin, 'ms' ) ) } мс.`
				] : [],
			]
		},

		stall: lines => {
			const sum = first( own( 'stall', lines ), 'summary' )
			return [
				`Зависание пересылки: сломано ${ show( num( sum, 'broken' ) ) } из ${ show( num( sum, 'rounds' ) ) } раундов, неотвеченные грани в ${ show( num( sum, 'stalled' ) ) }, совпало в ${ show( num( sum, 'both' ) ) }.`,
			]
		},

	}

	const details: Record< string, ( lines: Line[] )=> string[] > = {

		delivery: lines => {
			const rounds = phase( lines, 'round' )
			const writes = rounds.slice( 1 ).map( line => num( line, 'write' ) ).filter( ( value ): value is number => value !== null )
			return [
				`Кругов ${ rounds.length }, первый холодный: ${ show( num( rounds[0], 'delivery' ) ) } мс, в статистику не входит.`,
				`Худший тёплый круг: ${ show( num( first( lines, 'summary' ), 'max' ) ) } мс.`,
				`Локальная запись с подписью: медиана ${ show( median( writes ) ) } мс.`,
			]
		},

		catalog: lines => {
			const sum = first( lines, 'summary' )
			const masters = phase( lines, 'master' )
			const slow = [ ... masters ].sort( ( a, b )=> ( num( b, 'open.median' ) ?? 0 ) - ( num( a, 'open.median' ) ?? 0 ) )[0]
			return [
				`Заполнение каталога автором: ${ show( num( first( lines, 'fill' ), 'ms' ) ) } мс.`,
				`Первое открытие: p95 ${ show( num( sum, 'open.p95' ) ) } мс, максимум ${ show( num( sum, 'open.max' ) ) } мс.`,
				`Возврат после ${ show( num( sum, 'changes' ) ) } правок: каталог из локальной копии за ${ show( num( sum, 'show.median' ) ) } мс, новые цены за ${ show( num( sum, 'caught.median' ) ) } мс (p95 ${ show( num( sum, 'caught.p95' ) ) } мс).`,
				... slow ? [ `Дольше всех открывают читатели на ${ host( slow.master ) }: медиана ${ show( num( slow, 'open.median' ) ) } мс.` ] : [],
			]
		},

		collab: lines => {
			const open = first( lines, 'open' )
			const offline = first( lines, 'offline' )
			const writes = phase( lines, 'round' ).map( line => num( line, 'write.median' ) ).filter( ( value ): value is number => value !== null )
			return [
				`Открытие доски: ${ spread( open ) }, заполнение ${ show( num( open, 'fill' ) ) } мс.`,
				`Запись правки: медиана ${ show( median( writes ) ) } мс.`,
				... offline ? [
					`Офлайн-участников ${ show( num( offline, 'away' ) ) }: после возврата всё сошлось за ${ show( num( offline, 'converge.median' ) ) } мс (p95 ${ show( num( offline, 'converge.p95' ) ) } мс).`,
					`Офлайн-правок, видных онлайн до возврата: ${ show( num( offline, 'leaked' ) ) }. Победила правка «${ get( offline, 'conflict.winner' ) ?? '?' }».`,
				] : [],
			]
		},

		monitor: lines => {
			const sum = first( lines, 'summary' )
			const join = first( lines, 'join' )
			const writes = phase( lines, 'tick' ).map( line => num( line, 'write.median' ) ).filter( ( value ): value is number => value !== null )
			return [
				`Раскладка ${ get( lines[0], 'layout' ) ?? '?' }, хостов ${ show( num( sum, 'hosts' ) ) }, мастеров ${ show( num( sum, 'masters' ) ) }.`,
				`Все агенты видны дашборду через ${ show( num( join, 'discover' ) ) } мс после входа.`,
				`Запись такта хостом: медиана ${ show( median( writes ) ) } мс. Худший такт дашборда: ${ show( num( sum, 'lag.max' ) ) } мс.`,
			]
		},

		slot: lines => {
			const sum = first( lines, 'summary' )
			const local = get( sum, 'forge.local' )
			return [
				`Дольше всех ждали решения ${ show( num( sum, 'decision.max' ) ) } мс.`,
				local === 'no loser'
					? 'Проигравших нет, подделку расписания не проверяли.'
					: `Подделка мимо арбитра: своя База ${ local === 'accepted' ? 'приняла' : 'не приняла' } запись, у других клиентов видна у ${ show( num( sum, 'forge.visible' ) ) }.`,
			]
		},

		failover: lines => {
			const base = first( lines, 'baseline' )
			const downs = [ ... phase( lines, 'peer_down' ), ... phase( lines, 'root_down' ) ]
			return [
				... base ? [ get( base, 'ok' ) ? 'Исходная доставка до сбоев работает.' : 'Исходная доставка до сбоев не работает.' ] : [],
				... downs.map( line => `Падение ${ get( line, 'master' ) }: ${ show( num( line, 'writes' ) ) } записей, переключение p95 ${ show( num( line, 'switch.p95' ) ) } мс, догон после последней записи ${ spread( line, 'complete' ) }, потеряно у ${ show( num( line, 'lost' ) ) }.` ),
			]
		},

		stall: lines => {
			const rounds = phase( own( 'stall', lines ), 'round' )
			const inner = nested( 'stall', lines )
			const decisions = phase( inner, 'summary' ).filter( line => line.scenario === 'slot' ).map( line => num( line, 'decision.median' ) ).filter( ( value ): value is number => value !== null )
			const deliveries = phase( inner, 'summary' ).filter( line => line.scenario === 'delivery' ).map( line => num( line, 'median' ) ).filter( ( value ): value is number => value !== null )
			return [
				... rounds.filter( line => line.slot !== 'ok' || line.delivery !== 'ok' || ( get( line, 'unanswered' ) as unknown[] ?? [] ).length ).map( line => {
					const faces = ( get( line, 'unanswered' ) ?? [] ) as Line[]
					const masters = [ ... new Set( faces.map( face => face.master ) ) ].join( ', ' ) || 'нет'
					return `Раунд ${ show( num( line, 'round' ) ) }: слот ${ line.slot === 'ok' ? 'прошёл' : 'не прошёл' }, доставка ${ line.delivery === 'ok' ? 'прошла' : 'не прошла' }, неотвеченных граней ${ faces.length } (мастера: ${ masters }).`
				} ),
				... decisions.length ? [ `Вложенная запись на слот в ${ decisions.length } целых раундах: решение за ${ show( median( decisions ) ) } мс (медиана медиан).` ] : [],
				... deliveries.length ? [ `Вложенная доставка в ${ deliveries.length } целых раундах: ${ show( median( deliveries ) ) } мс (медиана медиан).` ] : [],
			]
		},

	}

	function cost( lines: Line[] ) {
		const stats = phase( lines, 'stats' ).flatMap( line => Object.values( ( line.masters ?? {} ) as Record< string, Line > ) )
		if( !stats.length ) return null
		const sum = ( path: string )=> stats.reduce( ( total, one )=> total + ( num( one, path ) ?? 0 ), 0 )
		const max = ( path: string )=> Math.max( ... stats.map( one => num( one, path ) ?? 0 ) )
		return { cpu: sum( 'cpu_s' ), memory: max( 'memory_mb' ), peak: max( 'peak_mb' ), disk: sum( 'disk_kb' ), count: stats.length }
	}

	function cost_note( scenario: string, lines: Line[] ) {
		const total = cost( lines )
		if( !total ) return []
		return [ `Цена мастеров (${ scenario }, ${ total.count } шт.): CPU ${ show( total.cpu ) } с, память до ${ show( total.memory ) } МБ, пик ${ show( total.peak ) } МБ, диск ${ total.disk >= 0 ? '+' : '' }${ show( total.disk ) } КБ.` ]
	}

	function cost_detail( lines: Line[] ) {
		return phase( lines, 'stats' ).flatMap( line => Object.entries( ( line.masters ?? {} ) as Record< string, Line > ).map( ([ name, one ])=>
			`${ name }: CPU ${ show( num( one, 'cpu_s' ) ) } с, память ${ show( num( one, 'memory_mb' ) ) } МБ, пик ${ show( num( one, 'peak_mb' ) ) } МБ, диск ${ show( num( one, 'disk_kb' ) ) } КБ.`
		) )
	}

	function metrics_of( section: Section ) {

		const { scenario, lines } = section
		const sum = first( own( scenario, lines ), 'summary' )
		const list = [] as Metric[]
		const add = ( key: string, title: string, value: number | null, unit = 'мс', lower = true )=> {
			if( value !== null ) list.push({ key, title, value, unit, lower })
		}

		if( scenario === 'delivery' ) {
			add( 'delivery.median', 'Доставка, медиана', num( sum, 'median' ) )
			add( 'delivery.p95', 'Доставка, p95', num( sum, 'p95' ) )
		}
		if( scenario === 'catalog' ) {
			add( 'catalog.open', 'Каталог: первое открытие', num( sum, 'open.median' ) )
			add( 'catalog.update', 'Каталог: правка цены', num( sum, 'update.median' ) )
			add( 'catalog.caught', 'Каталог: новые цены после возврата', num( sum, 'caught.median' ) )
		}
		if( scenario === 'collab' ) {
			add( 'collab.converge', 'Совместная работа: сходимость', num( sum, 'converge.median' ) )
			add( 'collab.offline', 'Совместная работа: после офлайна', num( sum, 'offline.median' ) )
		}
		if( scenario === 'monitor' ) {
			add( 'monitor.lag', 'Мониторинг: отставание, медиана', num( sum, 'lag.median' ) )
			add( 'monitor.lag95', 'Мониторинг: отставание, p95', num( sum, 'lag.p95' ) )
		}
		if( scenario === 'slot' ) {
			add( 'slot.decision', 'Слот: решение арбитра', num( sum, 'decision.median' ) )
			add( 'slot.booked', 'Слот: занято', num( sum, 'booked' ), 'шт.', false )
		}
		if( scenario === 'failover' ) {
			add( 'failover.peer', 'Сбой: переключение при падении узла', num( first( lines, 'peer_down' ), 'switch.median' ) )
			add( 'failover.root', 'Сбой: переключение при падении корня', num( first( lines, 'root_down' ), 'switch.median' ) )
			add( 'failover.lost', 'Сбой: потери', ( num( first( lines, 'peer_down' ), 'lost' ) ?? 0 ) + ( num( first( lines, 'root_down' ), 'lost' ) ?? 0 ), 'шт.' )
		}
		if( scenario === 'stall' ) {
			add( 'stall.broken', 'Зависание: сломанных раундов', num( sum, 'broken' ), 'шт.' )
		}

		const total = cost( lines )
		if( total ) add( scenario + '.cpu', `Цена ${ scenario }: CPU мастеров`, total.cpu, 'с' )

		return list
	}

	export class $bog_bazabench_digest {

		static split( lines: Line[], scenarios: string[] ) {
			return split( lines, scenarios )
		}

		static brief( section: Section ) {
			const brief = briefs[ section.scenario ]
			const main = brief ? brief( section.lines ) : [ `${ section.scenario }: строк отчёта ${ section.lines.length }.` ]
			return [ ... main, ... cost_note( section.scenario, section.lines ) ]
		}

		static detail( section: Section ) {
			const detail = details[ section.scenario ]
			return [ ... detail ? detail( section.lines ) : [], ... cost_detail( section.lines ) ]
		}

		static metrics( lines: Line[], scenarios: string[] ) {
			return split( lines, scenarios ).flatMap( metrics_of )
		}

		static diff( metric: Metric, other: Metric | undefined ) {
			if( !other ) return ''
			const delta = metric.value - other.value
			if( !delta ) return 'без изменений'
			const percent = other.value ? ` (${ delta > 0 ? '+' : '' }${ Math.round( delta / other.value * 100 ) }%)` : ''
			const better = ( delta < 0 ) === metric.lower
			return `${ delta > 0 ? '+' : '' }${ show( delta ) } ${ metric.unit }${ percent }, ${ better ? 'лучше' : 'хуже' }`
		}

	}

}
