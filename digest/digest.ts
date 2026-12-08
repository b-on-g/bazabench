namespace $ {

	type Line = Record< string, unknown >

	type Metric = {
		key: string
		title: string
		short: string
		value: number
		unit: string
		lower: boolean
	}

	type Section = {
		scenario: string
		lines: Line[]
	}

	export type $bog_bazabench_digest_series = {
		title: string
		type: 'bar' | 'line' | 'limit'
		values: number[]
	}

	export type $bog_bazabench_digest_figure = {
		title: string
		unit: string
		labels: string[]
		series: $bog_bazabench_digest_series[]
		note: string
	}

	type Figure = $bog_bazabench_digest_figure

	const titles: Record< string, string > = {
		delivery: 'Доставка',
		catalog: 'Каталог',
		collab: 'Совместная работа',
		monitor: 'Мониторинг',
		slot: 'Запись на слот',
		failover: 'Сбой мастера',
		stall: 'Зависание пересылки',
		cost: 'Цена мастеров',
		limit: 'Предел мастеров',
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

	function nums( lines: Line[], path: string ) {
		return lines.map( line => num( line, path ) ).filter( ( value ): value is number => value !== null )
	}

	function show( value: number | null ) {
		if( value === null ) return '?'
		const rounded = Math.abs( value ) >= 100 ? Math.round( value ) : Math.round( value * 10 ) / 10
		const [ whole, part ] = String( Math.abs( rounded ) ).split( '.' )
		const grouped = whole.length > 4 ? whole.replace( /\B(?=(\d{3})+$)/g, ' ' ) : whole
		return ( rounded < 0 ? '-' : '' ) + grouped + ( part ? ',' + part : '' )
	}

	function ms( value: number | null ) {
		return `${ show( value ) } мс`
	}

	function count( value: number | null, forms: readonly [ string, string, string ] ) {
		if( value === null ) return `? ${ forms[2] }`
		return `${ show( value ) } ${ $bog_bazabench_plural( value, forms ) }`
	}

	function times( big: number | null, small: number | null ) {
		if( big === null || !small ) return '?'
		return 'в ' + count( Math.round( big / small * 10 ) / 10, [ 'раз', 'раза', 'раз' ] )
	}

	function slower( big: number | null, small: number | null, than: string ) {
		if( big !== null && small && big / small < 1.1 ) return `за то же время, ${ than.replace( 'чем', 'что и' ) }`
		return `${ times( big, small ) } дольше, ${ than }`
	}

	function median( list: number[] ) {
		if( !list.length ) return null
		const sorted = [ ... list ].sort( ( a, b )=> a - b )
		return sorted[ Math.floor( sorted.length / 2 ) ]
	}

	function host( uri: unknown ) {
		return String( uri ?? '' ).replace( /^\w+:\/\//, '' ).replace( /\/$/, '' )
	}

	function short_host( uri: unknown ) {
		const full = host( uri )
		const name = full.split( '.' )[0]
		if( /^\d+$/.test( name ) ) return ':' + full.split( ':' ).pop()
		return name.split( '-' ).pop()!
	}

	function phase( lines: Line[], name: string ) {
		return lines.filter( line => line.phase === name )
	}

	function first( lines: Line[], name: string ) {
		return lines.find( line => line.phase === name )
	}

	function own( scenario: string, lines: Line[] ) {
		return lines.filter( line => line.scenario === scenario )
	}

	function nested( scenario: string, lines: Line[] ) {
		return lines.filter( line => line.scenario !== scenario && line.phase !== 'stats' )
	}

	function errors( lines: Line[] ) {
		return [ ... new Set( phase( lines, 'error' ).map( line => String( line.message ?? '' ) ) ) ]
	}

	function title( scenario: string ) {
		return titles[ scenario ] ?? scenario
	}

	function split( lines: Line[], scenarios: string[] ) {

		const sections = scenarios.map( scenario => ({ scenario, lines: [] as Line[] }) as Section )
		let current = -1
		let pending = [] as Line[]

		for( const line of lines ) {
			if( line.phase === 'meta' ) continue
			if( line.phase === 'stats' && !scenarios.includes( String( line.scenario ) ) ) continue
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

	const reasons: Record< string, string > = {
		slow: 'p95 доставки выше порога',
		cpu: 'CPU мастера дошёл до 90%',
		gen: 'упёрлись генераторы нагрузки, а не мастер',
		behind: 'до читателей доходит меньше 80% записей, часть пересылки между мастерами не идёт',
		none: 'доставки нет',
		top: 'предел не найден, последняя ступень пройдена',
	}

	function rate( value: number | null ) {
		return `${ count( value, [ 'запись', 'записи', 'записей' ] ) }/с`
	}

	function percent( share: number | null ) {
		return share === null ? '?' : `${ show( Math.round( share * 100 ) ) }%`
	}

	function config_title( line: Line ) {
		const size = num( line, 'masters' ) ?? 0
		if( size === 1 ) return '1 мастер'
		return `${ count( size, [ 'мастер', 'мастера', 'мастеров' ] ) }, ${ line.shape === 'tree' ? 'дерево' : 'звезда' }`
	}

	function config_where( line: Line ) {
		const size = num( line, 'masters' ) ?? 0
		if( size === 1 ) return 'на одном мастере'
		return `на ${ show( size ) } ${ $bog_bazabench_plural( size, [ 'мастере', 'мастерах', 'мастерах' ] ) } ${ line.shape === 'tree' ? 'деревом' : 'звездой' }`
	}

	function capacities( lines: Line[] ) {
		return phase( lines, 'capacity' ).sort( ( a, b )=> ( num( a, 'masters' ) ?? 0 ) - ( num( b, 'masters' ) ?? 0 ) || String( a.shape ).localeCompare( String( b.shape ) ) )
	}

	function ladder( lines: Line[], cap: Line ) {
		return phase( lines, 'step' )
			.filter( one => one.masters === cap.masters && one.shape === cap.shape )
			.sort( ( a, b )=> ( num( a, 'step' ) ?? 0 ) - ( num( b, 'step' ) ?? 0 ) )
	}

	function lower_bound( cap: Line ) {
		return cap.reason === 'top' || cap.reason === 'gen'
	}

	function capacity_text( cap: Line ) {
		if( !num( cap, 'capacity' ) ) return `меньше ${ rate( num( cap, 'limit_written' ) ) }: ${ cap.reason === 'slow' ? `уже при такой нагрузке p95 ${ ms( num( cap, 'limit_p95' ) ) }` : reasons[ String( cap.reason ) ] ?? cap.reason }`
		return `${ lower_bound( cap ) ? 'не меньше ' : '' }${ rate( num( cap, 'capacity' ) ) }`
	}

	function master_size( cap: Line ) {
		return `${ show( num( cap, 'cores' ) ) } vCPU и ${ show( Math.round( num( cap, 'ram_gb' ) ?? 0 ) ) } ГБ`
	}

	function figure( title: string, unit: string, labels: string[], series: $bog_bazabench_digest_series[], note: string ): Figure {
		return { title, unit, labels, series, note }
	}

	function bar( title: string, values: number[] ) {
		return { title, type: 'bar', values } as $bog_bazabench_digest_series
	}

	function line( title: string, values: number[] ) {
		return { title, type: 'line', values } as $bog_bazabench_digest_series
	}

	function limit( title: string, value: number, size: number ) {
		return { title, type: 'limit', values: Array.from( { length: size }, ()=> value ) } as $bog_bazabench_digest_series
	}

	function cold_slow( cold: number | null, sum: Line | undefined ) {
		return cold !== null && cold > 3 * ( num( sum, 'p95' ) ?? Infinity )
	}

	function spread_bars( lines: Line[], prefix: string ) {
		return [
			bar( 'медиана', lines.map( one => num( one, prefix + 'median' ) ?? 0 ) ),
			bar( 'p95', lines.map( one => num( one, prefix + 'p95' ) ?? 0 ) ),
		]
	}

	const charts: Record< string, ( lines: Line[] )=> Figure[] > = {

		delivery: lines => {
			const rounds = phase( lines, 'round' )
			const warm = rounds.slice( 1 )
			if( !warm.length ) return []
			const sum = first( lines, 'summary' )
			const deliveries = nums( warm, 'delivery' )
			const writes = nums( warm, 'write' )
			const worst = warm.reduce( ( a, b )=> ( num( b, 'delivery' ) ?? 0 ) > ( num( a, 'delivery' ) ?? 0 ) ? b : a )
			const labels = warm.map( one => String( ( num( one, 'round' ) ?? 0 ) + 1 ) )
			const mid = num( sum, 'median' ) ?? median( deliveries )
			const cold = num( rounds[0], 'delivery' )
			return [
				figure( 'Доставка по кругам', 'мс', labels, [ line( 'доставка', deliveries ) ],
					`Худший круг ${ show( ( num( worst, 'round' ) ?? 0 ) + 1 ) } занял ${ ms( num( worst, 'delivery' ) ) }, ${ times( num( worst, 'delivery' ), mid ) } дольше медианы. Первый, холодный круг на графике не показан${ cold_slow( cold, sum ) ? '' : `, он занял ${ ms( cold ) }` }.`,
				),
				figure( 'Запись с подписью по кругам', 'мс', labels, [ line( 'запись', writes ) ],
					`Медиана ${ ms( median( writes ) ) }, максимум ${ ms( Math.max( ... writes ) ) }. Запись занимает ${ show( Math.round( ( median( writes ) ?? 0 ) / ( mid || 1 ) * 100 ) ) }% медианы доставки, остальное время уходит на пересылку через мастера.`,
				),
			]
		},

		catalog: lines => {
			const sum = first( lines, 'summary' )
			const masters = phase( lines, 'master' )
			const updates = phase( lines, 'update' )
			const back = first( lines, 'back' )
			const list = [] as Figure[]
			if( masters.length ) {
				const sorted = [ ... masters ].sort( ( a, b )=> ( num( a, 'open.median' ) ?? 0 ) - ( num( b, 'open.median' ) ?? 0 ) )
				const fast = sorted[0]
				const slow = sorted[ sorted.length - 1 ]
				list.push( figure( 'Первое открытие по мастерам', 'мс', masters.map( one => short_host( one.master ) ), spread_bars( masters, 'open.' ),
					`p95 по всем читателям ${ ms( num( sum, 'open.p95' ) ) }. Дольше всех открывают на ${ short_host( slow.master ) }: ${ ms( num( slow, 'open.median' ) ) }, быстрее всех на ${ short_host( fast.master ) }: ${ ms( num( fast, 'open.median' ) ) }.`,
				) )
			}
			if( updates.length ) {
				list.push( figure( 'Правка цены по раундам', 'мс', updates.map( one => String( ( num( one, 'round' ) ?? 0 ) + 1 ) ),
					[ line( 'медиана', nums( updates, 'median' ) ), line( 'p95', nums( updates, 'p95' ) ) ],
					`Медиана по раундам от ${ ms( Math.min( ... nums( updates, 'median' ) ) ) } до ${ ms( Math.max( ... nums( updates, 'median' ) ) ) }, худший читатель ждал ${ ms( num( sum, 'update.max' ) ) }. Запись автора занимает ${ ms( median( nums( updates, 'write' ) ) ) }.`,
				) )
			}
			if( back ) {
				const shown = num( back, 'show.median' )
				const caught = num( back, 'caught.median' )
				list.push( figure( 'Возврат покупателя', 'мс', [ 'каталог из локальной копии', 'все новые цены' ], spread_bars( [ get( back, 'show' ) as Line, get( back, 'caught' ) as Line ], '' ),
					`Из локальной копии каталог показывается ${ times( num( sum, 'open.median' ), shown ) } быстрее первого открытия, ${ count( num( back, 'changes' ), [ 'новая цена догоняется', 'новые цены догоняются', 'новых цен догоняются' ] ) } ещё за ${ ms( caught === null || shown === null ? null : caught - shown ) }.`,
				) )
			}
			return list
		},

		collab: lines => {
			const sum = first( lines, 'summary' )
			const rounds = phase( lines, 'round' )
			const offline = first( lines, 'offline' )
			const list = [] as Figure[]
			if( rounds.length ) {
				list.push( figure( 'Сходимость по раундам', 'мс', rounds.map( one => String( ( num( one, 'round' ) ?? 0 ) + 1 ) ),
					[ line( 'медиана', nums( rounds, 'converge.median' ) ), line( 'p95', nums( rounds, 'converge.p95' ) ) ],
					`p95 по всем раундам ${ ms( num( sum, 'converge.p95' ) ) }, худший участник ждал ${ ms( num( sum, 'converge.max' ) ) }. Запись правки занимает ${ ms( median( nums( rounds, 'write.median' ) ) ) }.`,
				) )
			}
			if( offline && sum ) {
				list.push( figure( 'Онлайн и после офлайна', 'мс', [ 'онлайн', 'после офлайна' ], spread_bars( [ get( sum, 'converge' ) as Line, get( offline, 'converge' ) as Line ], '' ),
					`После возврата ${ count( num( offline, 'away' ), [ 'офлайн-участника', 'офлайн-участников', 'офлайн-участников' ] ) } правки сходятся ${ slower( num( offline, 'converge.median' ), num( sum, 'converge.median' ), 'чем онлайн' ) }, p95 ${ ms( num( offline, 'converge.p95' ) ) }. Офлайн-правок, видных онлайн до возврата: ${ show( num( offline, 'leaked' ) ) }.`,
				) )
			}
			return list
		},

		monitor: lines => {
			const sum = first( lines, 'summary' )
			const ticks = phase( lines, 'tick' )
			if( !ticks.length ) return []
			const interval = num( sum, 'interval' ) ?? 0
			const lags = nums( ticks, 'lag' )
			const over = lags.filter( lag => lag > interval ).length
			return [
				figure( 'Отставание дашборда по тактам', 'мс', ticks.map( one => String( num( one, 'tick' ) ) ),
					[ line( 'отставание', lags ), limit( `такт ${ show( interval ) } мс`, interval, lags.length ) ],
					`Отставание выше такта в ${ over } из ${ count( lags.length, [ 'такта', 'тактов', 'тактов' ] ) }, худший такт ${ ms( Math.max( ... lags ) ) }. Запись такта хостом занимает ${ ms( median( nums( ticks, 'write.median' ) ) ) }.`,
				),
			]
		},

		slot: lines => {
			const sum = first( own( 'slot', lines ), 'summary' )
			if( !sum ) return []
			return [
				figure( 'Решение арбитра', 'мс', [ 'медиана', 'p95', 'максимум' ],
					[ bar( 'решение', [ num( sum, 'decision.median' ) ?? 0, num( sum, 'decision.p95' ) ?? 0, num( sum, 'decision.max' ) ?? 0 ] ) ],
					`На ${ count( num( sum, 'slots' ), [ 'слот', 'слота', 'слотов' ] ) } претендовали ${ count( num( sum, 'clients' ), [ 'клиент', 'клиента', 'клиентов' ] ) }, дольше всех ждали ${ ms( num( sum, 'decision.max' ) ) }. Расписание у всех клиентов ${ get( sum, 'consistent' ) ? 'одинаковое' : 'расходится' }.`,
				),
			]
		},

		failover: lines => {
			const downs = [ ... phase( lines, 'peer_down' ), ... phase( lines, 'root_down' ) ]
			if( !downs.length ) return []
			return [
				figure( 'Падение мастера', 'мс', downs.map( one => `${ one.phase === 'root_down' ? 'корень' : 'узел' } ${ one.master }` ),
					[ bar( 'переключение', downs.map( one => num( one, 'switch.median' ) ?? 0 ) ), bar( 'догон после последней записи', downs.map( one => num( one, 'complete.median' ) ?? 0 ) ) ],
					`${ downs.map( one => `При падении ${ one.phase === 'root_down' ? 'корня' : 'узла' } ${ one.master } переключение заняло ${ ms( num( one, 'switch.median' ) ) }, догон после последней записи ${ ms( num( one, 'complete.median' ) ) }.` ).join( ' ' ) } Переключение дольше догона ${ times( Math.min( ... nums( downs, 'switch.median' ) ), Math.max( ... nums( downs, 'complete.median' ) ) ) }.`,
				),
			]
		},

		stall: lines => {
			const rounds = phase( own( 'stall', lines ), 'round' )
			if( !rounds.length ) return []
			const broken = rounds.map( one => one.slot !== 'ok' || one.delivery !== 'ok' ? 1 : 0 )
			const faces = rounds.map( one => ( ( get( one, 'unanswered' ) ?? [] ) as unknown[] ).length )
			const told = rounds.filter( ( _, index )=> broken[ index ] || faces[ index ] ).map( one => {
				const list = ( get( one, 'unanswered' ) ?? [] ) as Line[]
				const masters = [ ... new Set( list.map( face => face.master ) ) ].join( ', ' )
				return `Раунд ${ show( ( num( one, 'round' ) ?? 0 ) + 1 ) }: ${ one.slot === 'ok' && one.delivery === 'ok' ? 'прошёл' : 'сломан' }, ${ count( list.length, [ 'неотвеченная грань', 'неотвеченные грани', 'неотвеченных граней' ] ) }${ masters ? ` на ${ masters }` : '' }.`
			} )
			return [
				figure( 'Раунды пересылки', 'шт.', rounds.map( one => String( ( num( one, 'round' ) ?? 0 ) + 1 ) ),
					[ bar( 'сломан', broken ), bar( 'неотвеченных граней', faces ) ],
					[ ... told, `Целых раундов без граней: ${ broken.filter( ( flag, index )=> !flag && !faces[ index ] ).length } из ${ rounds.length }.` ].join( ' ' ),
				),
			]
		},

		limit: lines => {

			const caps = capacities( lines )
			if( !caps.length ) return []

			const longest = caps.map( cap => ladder( lines, cap ) ).reduce( ( a, b )=> b.length > a.length ? b : a, [] as Line[] )
			const labels = longest.map( one => show( num( one, 'agents' ) ) )
			const series = ( path: string )=> caps.map( cap => line( config_title( cap ), nums( ladder( lines, cap ), path ) ) )
			const single = caps.find( cap => cap.masters === 1 )
			const slo = num( caps[0], 'slo' ) ?? 1000
			const list = [] as Figure[]

			list.push( figure( 'Прошло записей в секунду по ступеням', 'записей/с', labels, series( 'passed' ),
				`По оси число агентов на мастер, каждый агент пишет раз в секунду. ${ single
					? `Один мастер пропускает ${ lower_bound( single ) ? 'не меньше ' : 'до ' }${ rate( num( single, 'capacity' ) ) } при p95 до ${ ms( slo ) }, дальше ${ reasons[ String( single.reason ) ] ?? single.reason }.`
					: '' }`,
			) )

			const p95s = caps.map( cap => num( cap, 'limit_p95' ) ).filter( ( value ): value is number => value !== null )
			list.push( figure( 'p95 доставки по ступеням', 'мс', labels, [ ... series( 'latency.p95' ), limit( `порог ${ show( slo ) } мс`, slo, labels.length ) ],
				p95s.length
					? `На ступени, где конфигурация упёрлась, p95 доходил до ${ ms( Math.max( ... p95s ) ) }. Доставка считается от записи у писателя до появления у читателя на том же и на соседнем мастере.`
					: `Ни одна конфигурация не вышла за порог ${ ms( slo ) }.`,
			) )

			const sizes = [ ... new Set( caps.map( cap => num( cap, 'masters' ) ?? 0 ) ) ]
			if( sizes.length > 1 ) {
				const pick = ( size: number, shape: string )=> caps.find( cap => cap.masters === size && ( cap.shape === shape || size <= 2 ) )
				const total = ( shape: string )=> sizes.map( size => num( pick( size, shape ), 'capacity' ) ?? 0 )
				const trees = caps.some( cap => cap.shape === 'tree' )
				const main = total( trees ? 'tree' : 'star' )
				const what = trees ? 'ёмкость дерева' : 'ёмкость'
				list.push( figure( 'Общая ёмкость по числу мастеров', 'записей/с', sizes.map( size => show( size ) ),
					trees ? [ bar( 'звезда', total( 'star' ) ), bar( 'дерево', main ) ] : [ bar( 'ёмкость', main ) ],
					`Ёмкость считается как записи в секунду на лучшей ступени, где p95 до ${ ms( slo ) }.${ trees ? ' На одном и двух мастерах звезда и дерево совпадают.' : '' } ${ main[ main.length - 1 ] > main[0] * 1.2
						? `С ${ count( sizes[0], [ 'мастера', 'мастеров', 'мастеров' ] ) } до ${ show( sizes[ sizes.length - 1 ] ) } ${ what } выросла ${ times( main[ main.length - 1 ], main[0] ) }.`
						: `С ростом числа мастеров ${ what } не растёт: ${ sizes.map( ( size, index )=> `${ count( size, [ 'мастер', 'мастера', 'мастеров' ] ) } ${ lower_bound( pick( size, trees ? 'tree' : 'star' ) ?? {} ) ? 'не меньше ' : '' }${ show( main[ index ] ) }` ).join( ', ' ) }.` }`,
				) )
			}

			const priced = caps.filter( cap => num( cap, 'cpu_per_1000' ) !== null )
			if( priced.length ) {
				const values = priced.map( cap => num( cap, 'cpu_per_1000' )! )
				list.push( figure( 'CPU мастеров на 1000 записей', 'с CPU', priced.map( config_title ), [ bar( 'CPU', values ) ],
					`Секунды CPU всех мастеров на каждые 1000 записей на лучшей ступени. Меньше всего ${ config_title( priced[ values.indexOf( Math.min( ... values ) ) ] ) }: ${ show( Math.min( ... values ) ) } с, больше всего ${ config_title( priced[ values.indexOf( Math.max( ... values ) ) ] ) }: ${ show( Math.max( ... values ) ) } с.`,
				) )
			}

			const stars = caps.filter( cap => cap.shape === 'star' && ( num( cap, 'masters' ) ?? 0 ) > 2 && num( cap, 'root_share' ) !== null )
			if( stars.length ) {
				const root = stars.map( cap => ( num( cap, 'limit_root_share' ) ?? num( cap, 'root_share' ) ?? 0 ) * 100 )
				const leaf = stars.map( cap => ( num( cap, 'limit_leaf_share' ) ?? num( cap, 'leaf_share' ) ?? 0 ) * 100 )
				list.push( figure( 'CPU корня и листьев звезды на пределе', '%', stars.map( config_title ), [ bar( 'корень', root ), bar( 'самый занятый лист', leaf ) ],
					`Доля CPU сервера на ступени, где звезда упёрлась. ${ root.some( ( value, index )=> value > leaf[ index ] * 1.5 ) ? 'Корень загружен заметно сильнее листьев: весь трафик между листьями идёт через него.' : 'Корень загружен не сильнее листьев.' }`,
				) )
			}

			return list
		},

	}

	const facts: Record< string, ( lines: Line[] )=> string[] > = {

		limit: lines => capacities( lines ).map( cap => {
			const limit_at = num( cap, 'limit_agents' )
			const held = !!num( cap, 'capacity' )
			return `${ config_title( cap ) }: ёмкость ${ capacity_text( cap ) }${ held ? ` при p95 ${ ms( num( cap, 'p95' ) ) }` : '' }${ held && ( num( cap, 'masters' ) ?? 1 ) > 1 ? `, ${ rate( num( cap, 'per_master' ) ) } на мастер` : '' }${ num( cap, 'hop_ms' ) !== null ? `, прыжок между мастерами +${ ms( num( cap, 'hop_ms' ) ) }` : '' }. ${ limit_at !== null ? `На ступени ${ count( limit_at, [ 'агент', 'агента', 'агентов' ] ) } на мастер: ` : 'Итог: ' }${ reasons[ String( cap.reason ) ] ?? cap.reason }${ cap.stalled ? ', пересылка между мастерами не шла' : '' }.`
		} ),

		catalog: lines => {
			const fill = first( lines, 'fill' )
			return fill ? [ `Автор заполнил каталог из ${ count( num( fill, 'items' ), [ 'товара', 'товаров', 'товаров' ] ) } за ${ ms( num( fill, 'ms' ) ) }.` ] : []
		},

		collab: lines => {
			const open = first( lines, 'open' )
			const offline = first( lines, 'offline' )
			return [
				... open ? [ `Доска из ${ count( num( open, 'items' ), [ 'задачи', 'задач', 'задач' ] ) } открывается у участников за ${ ms( num( open, 'median' ) ) }, p95 ${ ms( num( open, 'p95' ) ) }.` ] : [],
				... offline ? [ `Конфликт правок одного поля разрешился ${ get( offline, 'conflict.consistent' ) ? 'у всех одинаково' : 'у участников по-разному' }, победила правка «${ get( offline, 'conflict.winner' ) ?? '?' }».` ] : [],
			]
		},

		monitor: lines => {
			const join = first( lines, 'join' )
			return join ? [ `Раскладка ${ get( join, 'layout' ) ?? '?' }: все ${ count( num( join, 'agents' ), [ 'агент виден', 'агента видны', 'агентов видны' ] ) } дашборду через ${ ms( num( join, 'discover' ) ) } после входа.` ] : []
		},

		slot: lines => {
			const sum = first( own( 'slot', lines ), 'summary' )
			const local = get( sum, 'forge.local' )
			if( !sum ) return []
			if( local === 'no loser' ) return [ 'Проигравших нет, подделку расписания не проверяли.' ]
			return [ `Проигравший записал себя в расписание мимо арбитра: своя База запись ${ local === 'accepted' ? 'приняла' : 'не приняла' }, подделка видна у ${ count( num( sum, 'forge.visible' ), [ 'другого клиента', 'других клиентов', 'других клиентов' ] ) }.` ]
		},

		failover: lines => {
			const base = first( lines, 'baseline' )
			const rejoin = first( lines, 'rejoin' )
			return [
				... base && !get( base, 'ok' ) ? [ 'Доставка до сбоев не работала.' ] : [],
				... rejoin ? [ get( rejoin, 'lost' )
					? `Вернувшийся корень ${ rejoin.master } не отдал новому клиенту ${ count( num( rejoin, 'values' ), [ 'значение', 'значения', 'значений' ] ) } за ${ ms( num( rejoin, 'limit' ) ) }.`
					: `Вернувшийся корень ${ rejoin.master } отдал новому клиенту ${ count( num( rejoin, 'values' ), [ 'значение', 'значения', 'значений' ] ) } за ${ ms( num( rejoin, 'ms' ) ) }.`
				] : [],
			]
		},

		stall: lines => {
			const inner = nested( 'stall', lines )
			const decisions = nums( phase( inner, 'summary' ).filter( one => one.scenario === 'slot' ), 'decision.median' )
			const deliveries = nums( phase( inner, 'summary' ).filter( one => one.scenario === 'delivery' ), 'median' )
			return [
				... decisions.length ? [ `В целых раундах арбитр решает за ${ ms( median( decisions ) ) }, доставка идёт за ${ ms( median( deliveries ) ) } (медианы по раундам).` ] : [],
			]
		},

	}

	function stats_of( lines: Line[], scenarios: string[] ) {
		const all = phase( lines, 'stats' )
		const suite = all.find( one => !scenarios.includes( String( one.scenario ) ) )
		const parts = all.filter( one => scenarios.includes( String( one.scenario ) ) )
		return { suite, parts }
	}

	function masters_of( line: Line | undefined ) {
		return ( line?.masters ?? {} ) as Record< string, Line >
	}

	function cost_total( lines: Line[] ) {
		const stats = phase( lines, 'stats' ).flatMap( one => Object.values( masters_of( one ) ) )
		if( !stats.length ) return null
		return stats.reduce( ( total, one )=> total + ( num( one, 'cpu_s' ) ?? 0 ), 0 )
	}

	function cost( lines: Line[], scenarios: string[] ) {

		const { suite, parts } = stats_of( lines, scenarios )
		if( !suite && !parts.length ) return []

		const names = [ ... new Set( [ suite, ... parts ].flatMap( one => Object.keys( masters_of( one ) ) ) ) ].sort()
		const total = ( name: string, path: string, join: ( a: number, b: number )=> number )=> suite
			? num( masters_of( suite )[ name ], path ) ?? 0
			: parts.reduce( ( acc, one )=> join( acc, num( masters_of( one )[ name ], path ) ?? 0 ), 0 )

		const cpu = names.map( name => total( name, 'cpu_s', ( a, b )=> a + b ) )
		const memory = names.map( name => total( name, 'memory_mb', Math.max ) )
		const peak = names.map( name => total( name, 'peak_mb', Math.max ) )
		const disk = names.map( name => total( name, 'disk_kb', ( a, b )=> a + b ) )
		const pick = ( list: number[], dir: 1 | -1 )=> names[ list.indexOf( dir > 0 ? Math.max( ... list ) : Math.min( ... list ) ) ]
		const sum = ( list: number[] )=> list.reduce( ( a, b )=> a + b, 0 )
		const scope = suite ? 'весь прогон' : 'сценарии'

		const list = [
			figure( 'CPU мастеров', 'с', names, [ bar( 'CPU', cpu ) ],
				`За ${ scope } мастера потратили ${ show( sum( cpu ) ) } с CPU. Больше всех ${ pick( cpu, 1 ) }: ${ show( Math.max( ... cpu ) ) } с, меньше всех ${ pick( cpu, -1 ) }: ${ show( Math.min( ... cpu ) ) } с.`,
			),
			figure( 'Память мастеров', 'МБ', names, [ bar( 'в конце', memory ), bar( 'пик', peak ) ],
				`Пик памяти ${ show( Math.max( ... peak ) ) } МБ у ${ pick( peak, 1 ) }, в конце от ${ show( Math.min( ... memory ) ) } до ${ show( Math.max( ... memory ) ) } МБ.`,
			),
			figure( 'Диск мастеров', 'КБ', names, [ bar( 'прирост', disk ) ],
				`Диск вырос на ${ show( sum( disk ) ) } КБ на всех мастерах, больше всех у ${ pick( disk, 1 ) }: ${ show( Math.max( ... disk ) ) } КБ.`,
			),
		]

		if( parts.length > 1 ) {
			const by = parts.map( one => Object.values( masters_of( one ) ).reduce( ( total, master )=> total + ( num( master, 'cpu_s' ) ?? 0 ), 0 ) )
			const top = by.indexOf( Math.max( ... by ) )
			list.push( figure( 'CPU мастеров по сценариям', 'с', parts.map( one => title( String( one.scenario ) ) ), [ bar( 'CPU', by ) ],
				`Дороже всех по CPU ${ title( String( parts[ top ].scenario ) ).toLowerCase() }: ${ show( by[ top ] ) } с на всех мастерах.`,
			) )
		}

		return list
	}

	function metrics_of( section: Section ) {

		const { scenario, lines } = section
		const sum = first( own( scenario, lines ), 'summary' )
		const list = [] as Metric[]
		const add = ( key: string, title: string, short: string, value: number | null, unit = 'мс', lower = true )=> {
			if( value !== null ) list.push({ key, title, short, value, unit, lower })
		}

		if( scenario === 'delivery' ) {
			add( 'delivery.median', 'Доставка, медиана', 'доставка', num( sum, 'median' ) )
			add( 'delivery.p95', 'Доставка, p95', 'доставка p95', num( sum, 'p95' ) )
		}
		if( scenario === 'catalog' ) {
			add( 'catalog.open', 'Каталог: первое открытие', 'открытие', num( sum, 'open.median' ) )
			add( 'catalog.update', 'Каталог: правка цены', 'правка цены', num( sum, 'update.median' ) )
			add( 'catalog.caught', 'Каталог: новые цены после возврата', 'возврат', num( sum, 'caught.median' ) )
		}
		if( scenario === 'collab' ) {
			add( 'collab.converge', 'Совместная работа: сходимость', 'сходимость', num( sum, 'converge.median' ) )
			add( 'collab.offline', 'Совместная работа: после офлайна', 'офлайн', num( sum, 'offline.median' ) )
		}
		if( scenario === 'monitor' ) {
			add( 'monitor.lag', 'Мониторинг: отставание, медиана', 'дашборд', num( sum, 'lag.median' ) )
			add( 'monitor.lag95', 'Мониторинг: отставание, p95', 'дашборд p95', num( sum, 'lag.p95' ) )
		}
		if( scenario === 'slot' ) {
			add( 'slot.decision', 'Слот: решение арбитра', 'арбитр', num( sum, 'decision.median' ) )
			add( 'slot.booked', 'Слот: занято', 'занято', num( sum, 'booked' ), 'шт.', false )
		}
		if( scenario === 'failover' ) {
			add( 'failover.peer', 'Сбой: переключение при падении узла', 'падение узла', num( first( lines, 'peer_down' ), 'switch.median' ) )
			add( 'failover.root', 'Сбой: переключение при падении корня', 'падение корня', num( first( lines, 'root_down' ), 'switch.median' ) )
			add( 'failover.lost', 'Сбой: потери', 'потери', ( num( first( lines, 'peer_down' ), 'lost' ) ?? 0 ) + ( num( first( lines, 'root_down' ), 'lost' ) ?? 0 ), 'шт.' )
		}
		if( scenario === 'limit' ) {
			for( const cap of capacities( lines ) ) {
				const key = `limit.${ cap.masters }.${ cap.shape }`
				add( key, `Ёмкость: ${ config_title( cap ) }`, config_title( cap ), num( cap, 'capacity' ), 'записей/с', false )
				add( key + '.cpu', `CPU на 1000 записей: ${ config_title( cap ) }`, 'CPU ' + config_title( cap ), num( cap, 'cpu_per_1000' ), 'с' )
			}
		}
		if( scenario === 'stall' ) {
			add( 'stall.broken', 'Зависание: сломанных раундов', 'зависания', num( sum, 'broken' ), 'шт.' )
		}

		const total = cost_total( lines )
		if( total !== null ) add( scenario + '.cpu', `Цена ${ scenario }: CPU мастеров`, 'CPU ' + scenario, total, 'с' )

		return list
	}

	function best_capacity( caps: Line[], size: number ) {
		const list = caps.filter( cap => cap.masters === size )
		const value = Math.max( 0, ... list.map( cap => num( cap, 'capacity' ) ?? 0 ) )
		const cap = list.find( one => num( one, 'capacity' ) === value )
		return { value, lower: !!cap && value > 0 && lower_bound( cap ) }
	}

	function capacity_sizes( caps: Line[] ) {
		return [ ... new Set( caps.map( cap => num( cap, 'masters' ) ?? 0 ) ) ].sort( ( a, b )=> a - b )
	}

	function capacity_versus( mine: Line[], other: Line[], mine_title: string, other_title: string ): Figure | null {

		const caps = capacities( mine )
		const was = capacities( other )
		if( !caps.length || !was.length ) return null

		const sizes = capacity_sizes([ ... caps, ... was ])
		const told = sizes.map( size => {
			const now = best_capacity( caps, size )
			const then = best_capacity( was, size )
			return `${ count( size, [ 'мастер', 'мастера', 'мастеров' ] ) }: ${ now.lower ? 'не меньше ' : '' }${ show( now.value ) } против ${ then.lower ? 'не меньше ' : '' }${ show( then.value ) }`
		} )

		return figure( 'Общая ёмкость по числу мастеров: до и после', 'записей/с', sizes.map( size => show( size ) ),
			[ bar( mine_title, sizes.map( size => best_capacity( caps, size ).value ) ), bar( other_title, sizes.map( size => best_capacity( was, size ).value ) ) ],
			`Записей в секунду на лучшей ступени, где p95 до ${ ms( num( caps[0], 'slo' ) ?? 1000 ) }. ${ told.join( ', ' ) }.`,
		)
	}

	function limit_brief( lines: Line[], other: Line[] = [] ) {

		const caps = capacities( lines )
		const notes = [] as string[]
		const problems = [] as string[]
		if( !caps.length ) return { notes, problems }

		const slo = num( caps[0], 'slo' ) ?? 1000
		const masters = [ 'мастер', 'мастера', 'мастеров' ] as const
		const upper = ( text: string )=> text[0].toUpperCase() + text.slice( 1 )
		const sized = ( cap: Line )=> num( cap, 'cores' ) ? ` на ${ master_size( cap ) }` : ''
		const best = ( size: number )=> best_capacity( caps, size ).value
		const reached = ( size: number )=> Math.max( 0, ... caps.filter( cap => cap.masters === size ).map( cap => num( cap, 'capacity' ) || num( cap, 'limit_written' ) || 0 ) )

		const was = capacities( other )
		if( was.length ) {
			const both = capacity_sizes( caps ).filter( size => was.some( cap => cap.masters === size ) )
			const told = both.map( size => {
				const now = best_capacity( caps, size )
				const then = best_capacity( was, size )
				return `${ count( size, masters ) } ${ now.lower ? 'не меньше ' : '' }${ rate( now.value ) } вместо ${ then.lower ? 'не меньше ' : '' }${ show( then.value ) }`
			} )
			const grew = both.every( size => best_capacity( caps, size ).value > best_capacity( was, size ).value )
			if( told.length ) notes.push( `По сравнению с прогоном «до» ёмкость ${ grew ? 'выросла' : 'изменилась' }: ${ told.join( ', ' ) }.` )
		}

		const single = caps.find( cap => cap.masters === 1 )
		const one = single ? num( single, 'capacity' ) ?? 0 : 0
		if( single ) {
			const price = num( single, 'cpu_per_1000' )
			const roof = single.reason === 'top' ? ` Предел не найден: на верхней ступени p95 ${ ms( num( single, 'p95' ) ) }, больше нагрузки не подавали.` : ''
			notes.push( `Один мастер${ sized( single ) } держит ${ capacity_text( single ) }, это ${ show( one * 60 ) } записей в минуту с доставкой до ${ ms( slo ) }${ price !== null ? `; 1000 записей стоят ему ${ show( price ) } с CPU` : '' }.${ roof }` )
		}

		const sizes = capacity_sizes( caps ).filter( size => size > 1 )
		const scales = sizes.length > 0 && sizes.every( size => best( size ) > one )
		const wall = sizes.some( size => best( size ) * 10 < one )
		const top = sizes[ sizes.length - 1 ]
		if( single && sizes.length ) {
			const list = sizes.map( size => `${ count( size, masters ) } ${ best( size ) ? rate( best( size ) ) : `меньше ${ rate( reached( size ) ) }` }` ).join( ', ' )
			const one_text = `${ lower_bound( single ) ? 'не меньше ' : '' }${ rate( one ) }`
			if( scales ) notes.push( `С числом мастеров общая ёмкость растёт: ${ list } против ${ one_text } у одного.` )
			else if( wall ) notes.push( `Горизонтально масштабироваться сейчас нельзя: добавление мастеров снижает общую ёмкость. ${ upper( list ) } против ${ one_text } у одного мастера.` )
			else notes.push( `${ top === 2 ? 'Второй мастер' : 'Новые мастера' } пока не ${ top === 2 ? 'добавляет' : 'добавляют' } ёмкости: в этом сценарии каждая запись нужна клиентам каждого мастера, поэтому каждый мастер пропускает весь поток. ${ upper( list ) } против ${ one_text } у одного.` )
		}

		const shapes = caps.filter( cap => cap.masters === top )
		if( !scales && shapes.length > 1 && new Set( shapes.map( cap => Boolean( num( cap, 'capacity' ) ) ) ).size === 1 ) {
			notes.push( `Звезда и дерево на ${ show( top ) } мастерах упираются одинаково, значит, узкое место в пересылке между мастерами, а не в корне.` )
		}

		const hops = caps.map( cap => num( cap, 'hop_ms' ) ).filter( ( hop ): hop is number => hop !== null && hop > 0 )
		if( !scales && wall && hops.length ) {
			notes.push( `Прыжок между мастерами без нагрузки стоит ${ ms( Math.min( ... hops ) ) }, а под нагрузкой p95 доходит до ${ ms( Math.max( ... caps.map( cap => num( cap, 'limit_p95' ) ?? 0 ) ) ) }: задержку даёт пересылка Базы, а не сеть.` )
		}
		const edge = shapes.find( cap => num( cap, 'capacity' ) && num( cap, 'limit_p95' ) !== null )
		if( !scales && !wall && edge ) {
			const load = ( num( edge, 'limit_agents' ) ?? 0 ) * top || num( edge, 'limit_written' )
			notes.push( `На ${ show( top ) } ${ $bog_bazabench_plural( top, [ 'мастере', 'мастерах', 'мастерах' ] ) } p95 ${ ms( num( edge, 'p95' ) ) } на потоке ${ rate( num( edge, 'capacity' ) ) } и уже ${ ms( num( edge, 'limit_p95' ) ) } на потоке ${ rate( load ) }.${ hops.length ? ` Прыжок между мастерами без нагрузки стоит ${ ms( Math.min( ... hops ) ) }, так что задержку даёт пересылка Базы, а не сеть.` : '' }` )
		}

		const root = shapes.find( cap => cap.shape === 'star' )
		const root_share = root ? num( root, 'limit_root_share' ) ?? num( root, 'root_share' ) : null
		const leaf_share = root ? num( root, 'limit_leaf_share' ) ?? num( root, 'leaf_share' ) : null
		if( root && root_share !== null && leaf_share !== null ) {
			notes.push( `Под нагрузкой ${ rate( num( root, 'limit_written' ) ) } корень звезды занят на ${ percent( root_share ) } CPU, листья до ${ percent( leaf_share ) }.` )
		}

		const each = scales ? best( top ) / top : one
		if( each > 0 ) {
			const users = ( per_minute: number )=> Math.floor( each * 7 * 60 / ( 10 * per_minute ) )
			const least = single && lower_bound( single ) ? 'не меньше чем ' : ''
			notes.push( scales
				? `Сколько мастеров нужно: записей в секунду = пользователей × записей в минуту / 60, мастеров = записей в секунду / (${ show( each ) } × 0,7). При ${ show( each ) } записях/с на мастер один мастер с запасом 30% обслуживает ${ show( users( 6 ) ) } пользователей по 6 записей в минуту.`
				: `${ wall ? 'Пока пересылка не исправлена,' : 'Пока' } рост возможен только за счёт более мощного одного мастера. Одного такого мастера с запасом 30% хватает ${ least }на ${ show( users( 6 ) ) } пользователей по 6 записей в минуту или ${ show( users( 1 ) ) } пользователей по одной записи в минуту.` )
		}

		for( const cap of caps ) {
			if( cap.stalled ) problems.push( `${ config_where( cap ) } пересылка между мастерами не шла, это известное зависание из stall/README.md` )
			if( cap.reason === 'gen' ) problems.push( `${ config_where( cap ) } генераторам не хватило CPU, нужно больше серверов под gen=` )
		}

		return { notes, problems }
	}

	function summary( sections: Section[], other: Section[] = [] ) {

		const lines = sections.flatMap( one => own( one.scenario, one.lines ) )
		const find = ( scenario: string, name: string )=> first( own( scenario, lines ), name )
		const done = ( scenario: string )=> sections.some( one => one.scenario === scenario )
		const notes = [] as string[]
		const problems = [] as string[]

		for( const section of sections ) {
			const list = errors( own( section.scenario, section.lines ) )
			if( list.length ) problems.push( `сценарий «${ title( section.scenario ) }» не прошёл: ${ list.join( '; ' ) }` )
		}

		const delivery = find( 'delivery', 'summary' )
		if( delivery ) {
			const cold = num( find( 'delivery', 'round' ), 'delivery' )
			const slow = cold_slow( cold, delivery )
			notes.push( `Запись доходит до клиента на другом мастере за ${ ms( num( delivery, 'median' ) ) } в медиане, p95 ${ ms( num( delivery, 'p95' ) ) }.${ slow ? ` Первая запись после подключения шла ${ ms( cold ) }.` : '' }` )
		}

		const catalog = find( 'catalog', 'summary' )
		if( catalog ) notes.push( `Первый визит в каталог из ${ count( num( catalog, 'items' ), [ 'товара', 'товаров', 'товаров' ] ) } занимает ${ ms( num( catalog, 'open.median' ) ) }, вернувшийся покупатель видит каталог из локальной копии за ${ ms( num( catalog, 'show.median' ) ) }, правка цены доходит до ${ count( num( catalog, 'readers' ), [ 'читателя', 'читателей', 'читателей' ] ) } за ${ ms( num( catalog, 'update.median' ) ) }.` )

		const collab = find( 'collab', 'summary' )
		const offline = find( 'collab', 'offline' )
		if( collab ) notes.push( `Команда из ${ count( num( collab, 'members' ), [ 'человека', 'человек', 'человек' ] ) } видит правки друг друга за ${ ms( num( collab, 'converge.median' ) ) }${ offline ? `, после офлайна всё сходится за ${ ms( num( offline, 'converge.median' ) ) }` : '' }.` )
		if( offline && !get( offline, 'conflict.consistent' ) ) problems.push( 'конфликт офлайн-правок разрешился у участников по-разному' )
		if( offline && num( offline, 'leaked' ) ) problems.push( `офлайн-правки видны онлайн до возврата: ${ show( num( offline, 'leaked' ) ) }` )

		const slot = find( 'slot', 'summary' )
		if( slot ) notes.push( `Арбитр подтверждает запись на слот за ${ ms( num( slot, 'decision.median' ) ) }, p95 ${ ms( num( slot, 'decision.p95' ) ) }, занято ${ count( num( slot, 'booked' ), [ 'место', 'места', 'мест' ] ) } из ${ show( num( slot, 'slots' ) ) }.` )
		if( slot && !get( slot, 'consistent' ) ) problems.push( 'расписание слотов у клиентов расходится' )
		if( slot && num( slot, 'forge.visible' ) ) problems.push( `подделка расписания мимо арбитра видна у ${ count( num( slot, 'forge.visible' ), [ 'клиента', 'клиентов', 'клиентов' ] ) }` )

		const monitor = find( 'monitor', 'summary' )
		if( monitor ) notes.push( `Дашборд на ${ count( num( monitor, 'agents' ), [ 'агенте', 'агентах', 'агентах' ] ) } отстаёт на ${ ms( num( monitor, 'lag.median' ) ) }, p95 ${ ms( num( monitor, 'lag.p95' ) ) } при такте ${ ms( num( monitor, 'interval' ) ) }, по p95 ${ get( monitor, 'keeps_up' ) ? 'успевает' : 'не успевает' }.` )

		const downs = [ find( 'failover', 'peer_down' ), find( 'failover', 'root_down' ) ].filter( ( one ): one is Line => !!one )
		if( downs.length ) {
			const lost = downs.reduce( ( total, one )=> total + ( num( one, 'lost' ) ?? 0 ), 0 )
			notes.push( `При падении мастера клиенты переключаются на запасной за ${ ms( Math.max( ... nums( downs, 'switch.median' ) ) ) }, читателей с потерями: ${ lost }.` )
		}
		const rejoin = find( 'failover', 'rejoin' )
		if( rejoin && get( rejoin, 'lost' ) ) problems.push( `вернувшийся корневой мастер не отдал новому клиенту ${ count( num( rejoin, 'values' ), [ 'значение', 'значения', 'значений' ] ) } за ${ ms( num( rejoin, 'limit' ) ) }` )

		const stall = find( 'stall', 'summary' )
		if( stall && num( stall, 'broken' ) ) problems.push( `пересылка между мастерами зависла в ${ show( num( stall, 'broken' ) ) } из ${ count( num( stall, 'rounds' ), [ 'раунда', 'раундов', 'раундов' ] ) }, неотвеченные грани совпали со сломанными в ${ show( num( stall, 'both' ) ) }` )

		const limit = sections.find( one => one.scenario === 'limit' )
		if( limit ) {
			const told = limit_brief( own( 'limit', limit.lines ), other.flatMap( one => one.scenario === 'limit' ? own( 'limit', one.lines ) : [] ) )
			notes.push( ... told.notes )
			problems.push( ... told.problems )
		}

		if( problems.length ) notes.push( `Найдены проблемы: ${ problems.join( '; ' ) }.` )
		else if( done( 'failover' ) || done( 'stall' ) ) notes.push( 'Проблем Базы в этом прогоне не найдено.' )

		return notes
	}

	function versus( mine: Metric[], other: Metric[] ): Figure | null {

		const pairs = mine
			.filter( one => one.unit === 'мс' )
			.map( one => ({ one, two: other.find( two => two.key === one.key ) }) )
			.filter( ( pair ): pair is { one: Metric, two: Metric } => !!pair.two && pair.two.value > 0 && pair.one.value > 0 )
		if( !pairs.length ) return null

		const ratios = pairs.map( ({ one, two })=> Math.round( one.value / two.value * 100 ) / 100 )
		const order = ratios.map( ( _, index )=> index ).sort( ( a, b )=> ratios[ b ] - ratios[ a ] )
		const worst = order[0]
		const best = order[ order.length - 1 ]
		const slower = ratios.filter( ratio => ratio > 1 ).length
		const tell = ( index: number )=> `метрика «${ pairs[ index ].one.short }»: ${ ms( pairs[ index ].one.value ) } против ${ ms( pairs[ index ].two.value ) }`

		return figure( 'Время этого прогона к сравниваемому', 'раз', pairs.map( pair => pair.one.short ),
			[ bar( 'этот / сравниваемый', ratios ), limit( 'одинаково', 1, ratios.length ) ],
			`Дольше в этом прогоне ${ slower } из ${ count( ratios.length, [ 'метрики', 'метрик', 'метрик' ] ) }. Сильнее всего выросла ${ tell( worst ) }, ${ times( pairs[ worst ].one.value, pairs[ worst ].two.value ) }.${ ratios[ best ] < 1 ? ` Сильнее всего сократилась ${ tell( best ) }.` : '' }`,
		)
	}

	export class $bog_bazabench_digest {

		static split( lines: Line[], scenarios: string[] ) {
			return split( lines, scenarios )
		}

		static title( scenario: string ) {
			return title( scenario )
		}

		static summary( sections: Section[], other: Section[] = [] ) {
			return summary( sections, other )
		}

		static figures( section: Section ): Figure[] {
			return charts[ section.scenario ]?.( section.lines ) ?? []
		}

		static key( sections: Section[], other: Section[], mine_title: string, other_title: string ): Figure[] {
			const mine = sections.find( one => one.scenario === 'limit' )
			if( !mine ) return []
			const was = other.find( one => one.scenario === 'limit' )
			const pair = was && capacity_versus( own( 'limit', mine.lines ), own( 'limit', was.lines ), mine_title, other_title )
			if( pair ) return [ pair ]
			return charts.limit( mine.lines ).filter( one => one.title === 'Общая ёмкость по числу мастеров' )
		}

		static facts( section: Section ) {
			const list = errors( own( section.scenario, section.lines ) ).map( message => `Сценарий не прошёл: ${ message }.` )
			return [ ... list, ... facts[ section.scenario ]?.( section.lines ) ?? [] ]
		}

		static cost( lines: Line[], scenarios: string[] ): Figure[] {
			return cost( lines, scenarios )
		}

		static metrics( lines: Line[], scenarios: string[] ) {
			return split( lines, scenarios ).flatMap( metrics_of )
		}

		static versus( mine: Metric[], other: Metric[] ) {
			return versus( mine, other )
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
