namespace $ {

	type Load = {
		agents: number
		interval: number
		per_land: number
		start: number
		lands: readonly string[]
	}

	export class $bog_bazabench_limit_client extends $bog_bazabench_part {

		Dict( land: string ) {
			return this.base().Land( land ).Data( $giper_baza_dict )
		}

		@ $mol_mem
		load( next = null as Load | null ) {
			return next
		}

		@ $mol_mem
		sources( next = {} as Record< string, number > ) {
			return next
		}

		pumped = null as Load | null
		done = 0
		readonly seqs = new Map< number, number >()
		readonly written = [] as number[]
		readonly last = new Map< string, number >()
		readonly samples = [] as [ seen: number, latency: number, hops: number, count: number ][]

		auto() {
			this.pump()
			for( const land of Object.keys( this.sources() ) ) this.scan( land )
		}

		pump() {

			const load = this.load()
			if( !load?.agents ) return

			if( this.pumped !== load ) {
				this.pumped = load
				this.done = 0
			}

			const now = Date.now()
			const due = Math.floor( ( now - load.start ) / load.interval * load.agents )
			if( due - this.done > load.agents ) this.done = due - load.agents

			for( ; this.done < due; ++ this.done ) {
				const agent = this.done % load.agents
				const seq = ( this.seqs.get( agent ) ?? 0 ) + 1
				const land = load.lands[ Math.floor( agent / load.per_land ) % load.lands.length ]
				this.Dict( land ).dive( 'a' + agent, $giper_baza_atom_text, null )!.val( `${ seq } ${ now }` )
				this.seqs.set( agent, seq )
				this.written.push( now )
			}

		}

		@ $mol_mem_key
		scan( land: string ) {

			const hops = this.sources()[ land ]
			const dict = this.Dict( land )
			const now = Date.now()

			for( const key of dict.keys() ) {
				const text = dict.dive( key, $giper_baza_atom_text )?.val()
				if( !text ) continue
				const [ seq, at ] = text.split( ' ' ).map( Number )
				const id = `${ land }/${ key }`
				const was = this.last.get( id ) ?? 0
				if( seq <= was ) continue
				this.last.set( id, seq )
				this.samples.push([ now, now - at, hops, was ? seq - was : 1 ])
			}

			return null
		}

		make( count: number ) {
			this.$.$giper_baza_auth.current().pass()
			const links = Array.from( { length: count }, ()=> this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]]).link().str )
			this.base().keep( links )
			return links
		}

		read( near: readonly string[], far: readonly string[], hops: number ) {
			this.sources({
				... this.sources(),
				... Object.fromEntries( near.map( land => [ land, 0 ] ) ),
				... Object.fromEntries( far.map( land => [ land, hops ] ) ),
			})
			this.base().keep([ ... near, ... far ])
			return true
		}

		take( from: number, to: number ) {

			const inside = ( at: number )=> at >= from && at < to
			const written = this.written.filter( inside ).length

			const latency = {} as Record< number, number[] >
			const delivered = {} as Record< number, number >
			for( const [ seen, ms, hops, count ] of this.samples ) {
				if( !inside( seen ) ) continue
				;( latency[ hops ] ??= [] ).push( ms )
				delivered[ hops ] = ( delivered[ hops ] ?? 0 ) + count
			}

			this.written.splice( 0, this.written.filter( at => at < to ).length )
			this.samples.splice( 0, this.samples.filter( ([ seen ])=> seen < to ).length )

			return {
				written,
				hops: Object.fromEntries( Object.keys( latency ).map( hops => [ hops, {
					delivered: delivered[ Number( hops ) ],
					sketch: $bog_bazabench_limit_sketch( latency[ Number( hops ) ] ),
				} ] ) ),
			}
		}

		list( command: $bog_bazabench_command, name: string ) {
			return this.text( command, name ).split( ',' ).filter( Boolean )
		}

		command( command: $bog_bazabench_command, started: number ) {
			switch( command.cmd ) {
				case 'limit_make': return this.make( this.num( command, 'lands' ) ).join( ',' )
				case 'limit_load': {
					this.load({
						agents: this.num( command, 'agents' ),
						interval: this.num( command, 'interval' ),
						per_land: this.num( command, 'per_land' ),
						start: started,
						lands: this.list( command, 'lands' ),
					})
					return { started }
				}
				case 'limit_read': return this.read( this.list( command, 'near' ), this.list( command, 'far' ), this.num( command, 'hops' ) )
				case 'limit_take': return this.take( this.num( command, 'from' ), this.num( command, 'to' ) )
			}
			return super.command( command, started )
		}

	}

}
