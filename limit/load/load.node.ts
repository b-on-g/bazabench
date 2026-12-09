namespace $ {

	type Taken = {
		written: number
		shared: number
		hops: Record< string, { delivered: number, sketch: $bog_bazabench_limit_sketch } >
		kinds: Record< string, { written: number, delivered: number, sketch: $bog_bazabench_limit_sketch } >
	}

	export function $bog_bazabench_limit_load_share( total: number, parts: number, index: number ) {
		return Math.floor( total / parts ) + ( index < total % parts ? 1 : 0 )
	}

	export class $bog_bazabench_limit_load extends $bog_bazabench_scenario {

		name() {
			return 'load'
		}

		profile() {
			return $bog_bazabench_limit_profile( this.arg( 'profile', 'limit' ) )
		}

		pick( name: Exclude< keyof $bog_bazabench_limit_profile_values, 'steps' > ) {
			return this.num( name, this.profile()[ name ] )
		}

		steps() {
			return this.arg( 'steps', this.profile().steps ).split( ',' ).map( Number )
		}

		hold() {
			return this.num( 'hold', 30000 )
		}

		warm() {
			return this.num( 'warm', 10000 )
		}

		interval() {
			return this.pick( 'interval' )
		}

		writers() {
			return this.num( 'writers', 1 )
		}

		mode() {
			return this.arg( 'mode', 'ring' ) as 'ring' | 'own'
		}

		every() {
			return this.mode() === 'own' ? this.num( 'every', 10 ) : 0
		}

		per_land() {
			return this.mode() === 'own' ? this.num( 'per_land', 1 ) : this.pick( 'per_land' )
		}

		heavy() {
			return this.num( 'heavy', 0 )
		}

		payload() {
			return {
				bytes: this.pick( 'bytes' ),
				bytes_min: this.pick( 'bytes_min' ),
				photo_every: this.pick( 'photo_every' ),
				photo: this.pick( 'photo' ),
				photo_min: this.pick( 'photo_min' ),
			}
		}

		slo() {
			return this.pick( 'slo' )
		}

		gens() {
			return this.num( 'gens', 1 )
		}

		gen() {
			return this.num( 'gen', 0 )
		}

		first() {
			return this.num( 'first', 0 )
		}

		shape() {
			return this.arg( 'shape', 'star' ) as $bog_bazabench_topology_kind
		}

		tags() {
			return { gen: this.gen() }
		}

		mine( agents: number ) {
			return $bog_bazabench_limit_load_share( agents, this.gens(), this.gen() )
		}

		uploads() {
			return this.heavy() > 0 && this.gen() === 0
		}

		procs() {
			return this.writers() + 1 + ( this.uploads() ? 1 : 0 )
		}

		master_of( index: number ) {
			return this.masters()[ Math.floor( ( index - this.first() ) / this.procs() ) ]
		}

		Writer( master: number, writer: number ) {
			return this.Node( this.first() + master * this.procs() + writer )
		}

		Reader( master: number ) {
			return this.Node( this.first() + master * this.procs() + this.writers() )
		}

		Uploader() {
			return this.Node( this.first() + this.writers() + 1 )
		}

		pairs() {
			return this.masters().flatMap( ( _, master )=> Array.from( { length: this.writers() }, ( _, writer )=> [ master, writer ] as const ) )
		}

		all() {
			const clients = this.masters().flatMap( ( _, master )=> [ ... Array.from( { length: this.writers() }, ( _, writer )=> this.Writer( master, writer ) ), this.Reader( master ) ] )
			return this.uploads() ? [ ... clients, this.Uploader() ] : clients
		}

		hops( from: number, to: number ) {
			const hosts = this.masters().map( ( url, index )=> ({ name: 'm' + index, url }) )
			return $bog_bazabench_topology_hops( $bog_bazabench_topology_shape( hosts, this.shape(), this.num( 'branch', 2 ) ) )( from, to )
		}

		stop_file() {
			const out = this.arg( 'out', 'bog/bazabench/reports' )
			return out === '-' ? null : $node.path.resolve( out, 'stop' )
		}

		@ $mol_action
		wake( limit = 180000 ) {
			for( const master of this.masters() ) {
				for( let spent = 0; ; spent += 2000 ) {
					try {
						this.$.$mol_fetch.response( master )
						break
					} catch( error ) {
						if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
						if( spent > limit ) $mol_fail( new Error( `Мастер ${ master } не отвечает` ) )
						this.$.$mol_wait_timeout( 2000 )
					}
				}
			}
		}

		@ $mol_action
		setup() {

			$mol_wire_race( ... this.all().map( client => ()=> client.ready( 60000 ) ) )

			const most = $bog_bazabench_limit_load_share( this.mine( Math.max( ... this.steps() ) ), this.writers(), 0 )
			const count = Math.max( 1, Math.ceil( most / this.per_land() ) )
			const made = $mol_wire_race( ... this.pairs().map( ([ master, writer ])=> ()=> this.Writer( master, writer ).call({ cmd: 'limit_make', lands: count }) as string ) )

			const lands = this.masters().map( ( _, master )=> made.filter( ( _, index )=> this.pairs()[ index ][0] === master ) )
			const size = this.masters().length
			const own = this.mode() === 'own'

			const shared = own ? this.Writer( 0, 0 ).call({ cmd: 'limit_make', lands: 1 }) as string : ''
			const upload = this.uploads() ? this.Uploader().call({ cmd: 'limit_make', lands: 1 }) as string : ''
			if( upload ) lands[0] = [ ... lands[0], upload ]

			$mol_wire_race( ... this.masters().map( ( _, master )=> ()=> {
				const source = ( master + size - 1 ) % size
				return this.Reader( master ).call({
					cmd: 'limit_read',
					near: lands[ master ].join( ',' ),
					far: !own && size > 1 && this.num( 'far', 1 ) ? lands[ source ].join( ',' ) : '',
					hops: this.hops( source, master ),
					shared,
					shared_hops: this.masters().map( ( _, from )=> this.hops( from, master ) ).join( ',' ),
				})
			} ) )

			return { lands, shared, upload }
		}

		@ $mol_action
		cpu() {
			let busy = 0
			let total = 0
			for( const { times } of $node.os.cpus() ) {
				busy += times.user + times.nice + times.sys + times.irq
				total += times.user + times.nice + times.sys + times.irq + times.idle
			}
			return { busy, total }
		}

		@ $mol_action
		stopped() {
			const file = this.stop_file()
			return !!file && $node.fs.existsSync( file )
		}

		@ $mol_action
		step( index: number, start: number, { lands, shared, upload }: { lands: string[][], shared: string, upload: string } ) {

			const agents = this.steps()[ index ]
			const begin = start + index * this.hold()
			const now = $mol_wire_sync( Date ).now()
			if( begin > now ) this.$.$mol_wait_timeout( begin - now )

			const loaded = $mol_wire_race( ... this.pairs().map( ([ master, writer ])=> ()=> this.Writer( master, writer ).call({
				cmd: 'limit_load',
				agents: $bog_bazabench_limit_load_share( this.mine( agents ), this.writers(), writer ),
				interval: this.interval(),
				per_land: this.per_land(),
				lands: lands[ master ][ writer ],
				shared,
				every: this.every(),
				who: `m${ master }w${ writer }`,
				... this.payload(),
			}) as { started: number } ) )

			if( upload ) this.Uploader().call({
				cmd: 'limit_load', agents: 0, interval: this.interval(), per_land: 1, lands: upload, shared: '', every: 0, who: '', bytes: 0,
				heavy: this.heavy(), heavy_at: this.warm() + 1000,
			})

			const started = Math.max( ... loaded.map( one => one.started ) )
			const from = started + this.warm()
			const to = Math.max( begin + this.hold(), from + 1000 )

			const loaded_at = $mol_wire_sync( Date ).now()
			if( from > loaded_at ) this.$.$mol_wait_timeout( from - loaded_at )
			const cpu_from = this.cpu()

			const warmed_at = $mol_wire_sync( Date ).now()
			if( to > warmed_at ) this.$.$mol_wait_timeout( to - warmed_at )
			const cpu_to = this.cpu()

			const taken = $mol_wire_race( ... this.all().map( client => ()=> client.call({ cmd: 'limit_take', from, to }) as Taken ) )

			const keys = [ ... new Set( taken.flatMap( one => Object.keys( one.hops ) ) ) ]
			const hops = Object.fromEntries( keys.map( key => [ key, {
				delivered: taken.reduce( ( sum, one )=> sum + ( one.hops[ key ]?.delivered ?? 0 ), 0 ),
				sketch: $bog_bazabench_limit_sketch_merge( taken.flatMap( one => one.hops[ key ] ? [ one.hops[ key ].sketch ] : [] ) ),
			} ] ) )

			const all = $bog_bazabench_limit_sketch_merge( Object.values( hops ).map( one => one.sketch ) )
			const p95 = $bog_bazabench_limit_sketch_at( all, .95 )
			const verdict = p95 === null ? 'none' : p95 > this.slo() ? 'slow' : 'ok'

			const written = taken.reduce( ( sum, one )=> sum + one.written, 0 )
			const size = this.masters().length
			const far_expected = size < 2 ? 0 : shared ? taken.reduce( ( sum, one )=> sum + one.shared, 0 ) * ( size - 1 ) : written

			const names = [ ... new Set( taken.flatMap( one => Object.keys( one.kinds ?? {} ) ) ) ]
			const kinds = Object.fromEntries( names.map( name => [ name, {
				written: taken.reduce( ( sum, one )=> sum + ( one.kinds?.[ name ]?.written ?? 0 ), 0 ),
				delivered: taken.reduce( ( sum, one )=> sum + ( one.kinds?.[ name ]?.delivered ?? 0 ), 0 ),
				sketch: $bog_bazabench_limit_sketch_merge( taken.flatMap( one => one.kinds?.[ name ] ? [ one.kinds[ name ].sketch ] : [] ) ),
			} ] ) )

			const line = {
				step: index,
				agents,
				mine: this.mine( agents ),
				masters: this.masters().length,
				gens: this.gens(),
				from,
				to,
				written,
				far_expected,
				hops,
				kinds,
				gen_cpu: Math.round( ( cpu_to.busy - cpu_from.busy ) / ( cpu_to.total - cpu_from.total || 1 ) * 100 ) / 100,
				p95,
				verdict,
			}

			this.report( 'step', line )
			return line
		}

		@ $mol_action
		quiet( { lands }: { lands: string[][] } ) {
			$mol_wire_race( ... this.pairs().map( ([ master, writer ])=> ()=> this.Writer( master, writer ).call({
				cmd: 'limit_load', agents: 0, interval: this.interval(), per_land: this.per_land(), lands: lands[ master ][ writer ], shared: '', every: 0, who: '', bytes: 0, heavy: 0,
			}) ) )
		}

		@ $mol_action
		run() {

			this.Journal().file()
			this.wake()
			const lands = this.setup()
			const start = this.num( 'at', 0 ) || $mol_wire_sync( Date ).now()

			let done = 0
			let reason = 'top'
			for( ; done < this.steps().length; ++ done ) {
				if( this.stopped() ) {
					reason = 'stop'
					break
				}
				const line = this.step( done, start, lands )
				if( line.verdict !== 'ok' ) {
					reason = line.verdict
					++ done
					break
				}
			}

			this.quiet( lands )
			this.report( 'summary', { steps: done, reason } )

		}

	}

}
