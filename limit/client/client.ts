namespace $ {

	type Load = {
		agents: number
		interval: number
		per_land: number
		start: number
		lands: readonly string[]
		shared: string
		every: number
		who: string
		bytes: number
		bytes_min: number
		photo_every: number
		photo: number
		photo_min: number
		heavy: number
		heavy_at: number
	}

	type Kind = 'main' | 'photo' | 'heavy'

	const kinds = { a: 'main', b: 'main', p: 'photo', h: 'heavy' } as Record< string, Kind >

	const mark_of = ( key: string )=> /([abph])\d+$/.exec( key )?.[1] ?? 'a'

	const between = ( min: number, max: number )=> min >= max ? max : Math.floor( min + Math.random() * ( max - min + 1 ) )

	export class $bog_bazabench_limit_client extends $bog_bazabench_part {

		Dict( land: string ) {
			return this.base().Land( land ).Data( $giper_baza_dict )
		}

		@ $mol_mem
		load( next = null as Load | null ) {
			return next
		}

		@ $mol_mem
		sources( next = {} as Record< string, number | readonly number[] > ) {
			return next
		}

		pumped = null as Load | null
		done = 0
		heavy_done = false
		readonly ticks = new Map< number, number >()
		readonly seqs = new Map< string, number >()
		readonly written = [] as number[]
		readonly shared = [] as number[]
		readonly last = new Map< string, number >()
		readonly extra = [] as [ at: number, kind: Kind ][]
		readonly samples = [] as [ seen: number, latency: number, hops: number, count: number, kind: Kind ][]

		auto() {
			this.pump()
			for( const land of Object.keys( this.sources() ) ) this.scan( land )
		}

		pump() {

			const load = this.load()
			if( !load ) return

			if( this.pumped !== load ) {
				this.pumped = load
				this.done = 0
				this.heavy_done = false
			}

			const now = Date.now()
			if( load.heavy && !this.heavy_done && now - load.start >= load.heavy_at ) {
				this.heavy_done = true
				this.message( load.lands[0], 'h0', load.heavy, 'heavy' )
			}
			if( !load.agents ) return
			const due = Math.floor( ( now - load.start ) / load.interval * load.agents )
			if( due - this.done > load.agents ) this.done = due - load.agents

			for( ; this.done < due; ++ this.done ) {

				const agent = this.done % load.agents
				const tick = ( this.ticks.get( agent ) ?? 0 ) + 1
				this.ticks.set( agent, tick )

				const land = load.lands[ Math.floor( agent / load.per_land ) % load.lands.length ]
				if( load.photo_every > 0 && tick % load.photo_every === 0 ) {
					this.message( land, 'p' + agent, between( load.photo_min || load.photo, load.photo ), 'photo' )
					continue
				}

				const shared = !!load.shared && load.every > 0 && tick % load.every === 0 && this.Dict( load.shared ).can_change()
				const bytes = between( load.bytes_min || load.bytes, load.bytes )
				const mark = bytes > $bog_bazabench_limit_client.chunk ? 'b' : 'a'
				this.message( shared ? load.shared : land, shared ? `${ load.who }${ mark }${ agent }` : mark + agent, bytes, 'main' )

				this.written.push( now )
				if( shared ) this.shared.push( now )

			}

		}

		message( land: string, key: string, bytes: number, kind: Kind ) {
			const now = Date.now()
			const seq = ( this.seqs.get( `${ land }/${ key }` ) ?? 0 ) + 1
			this.put( land, key, seq, now, bytes )
			this.seqs.set( `${ land }/${ key }`, seq )
			if( kind !== 'main' ) this.extra.push([ now, kind ])
		}

		@ $mol_mem_key
		scan( land: string ) {

			const source = this.sources()[ land ]
			const dict = this.Dict( land )
			const now = Date.now()

			for( const key of dict.keys() ) {
				const hops = typeof source === 'number' ? source : source[ Number( /^m(\d+)/.exec( key )?.[1] ?? 0 ) ] ?? 0
				const stamp = this.stamp( land, key )
				if( !stamp ) continue
				const [ seq, at ] = stamp
				const id = `${ land }/${ key }`
				const was = this.last.get( id ) ?? 0
				if( seq <= was ) continue
				this.last.set( id, seq )
				this.samples.push([ now, now - at, hops, was ? seq - was : 1, kinds[ mark_of( key ) ] ])
			}

			return null
		}

		static chunk = 2 ** 15

		put( land: string, key: string, seq: number, now: number, bytes: number ) {

			const dict = this.Dict( land )
			if( mark_of( key ) === 'a' ) {
				dict.dive( key, $giper_baza_atom_text, null )!.val( `${ seq } ${ now } `.padEnd( bytes, 'x' ).trimEnd() )
				return
			}

			const size = $bog_bazabench_limit_client.chunk
			const count = Math.ceil( bytes / size )
			const chunks = Array.from( { length: count }, ( _, index )=> {
				const chunk = new Uint8Array( Math.max( 24, Math.min( size, bytes - index * size ) ) )
				const view = new DataView( chunk.buffer )
				view.setFloat64( 0, seq )
				view.setFloat64( 8, now )
				view.setFloat64( 16, count )
				return chunk
			} )
			dict.dive( key, $giper_baza_file, null )!.chunks( chunks )

		}

		stamp( land: string, key: string ): readonly [ seq: number, at: number ] | null {

			const dict = this.Dict( land )

			if( mark_of( key ) === 'a' ) {
				const text = dict.dive( key, $giper_baza_atom_text )?.val()
				if( !text ) return null
				const [ seq, at ] = text.split( ' ' ).map( Number )
				return [ seq, at ]
			}

			const chunks = dict.dive( key, $giper_baza_file )?.chunks() ?? []
			if( !chunks.length || chunks[0].byteLength < 24 ) return null

			const heads = chunks.map( chunk => new DataView( chunk.buffer, chunk.byteOffset, chunk.byteLength ) )
			const seq = heads[0].getFloat64( 0 )
			if( chunks.length < heads[0].getFloat64( 16 ) ) return null
			if( heads.some( head => head.byteLength < 24 || head.getFloat64( 0 ) !== seq ) ) return null
			return [ seq, heads[0].getFloat64( 8 ) ]

		}

		make( count: number ) {
			this.$.$giper_baza_auth.current().pass()
			const links = Array.from( { length: count }, ()=> this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]]).link().str )
			this.base().keep( links )
			return links
		}

		read( near: readonly string[], far: readonly string[], hops: number, shared: string, shared_hops: readonly number[] ) {
			this.sources({
				... this.sources(),
				... Object.fromEntries( near.map( land => [ land, 0 ] ) ),
				... Object.fromEntries( far.map( land => [ land, hops ] ) ),
				... shared ? { [ shared ]: shared_hops } : {},
			})
			this.base().keep([ ... near, ... far, ... shared ? [ shared ] : [] ])
			return true
		}

		take( from: number, to: number ) {

			const inside = ( at: number )=> at >= from && at < to
			const written = this.written.filter( inside ).length
			const shared = this.shared.filter( inside ).length
			this.shared.splice( 0, this.shared.filter( at => at < to ).length )

			const latency = {} as Record< number, number[] >
			const delivered = {} as Record< number, number >
			const other = {} as Record< string, { written: number, delivered: number, latency: number[] } >
			const slot = ( kind: string )=> other[ kind ] ??= { written: 0, delivered: 0, latency: [] }

			for( const [ seen, ms, hops, count, kind ] of this.samples ) {
				if( !inside( seen ) ) continue
				if( kind !== 'main' ) {
					slot( kind ).latency.push( ms )
					slot( kind ).delivered += count
					continue
				}
				;( latency[ hops ] ??= [] ).push( ms )
				delivered[ hops ] = ( delivered[ hops ] ?? 0 ) + count
			}
			for( const [ at, kind ] of this.extra ) if( inside( at ) ) ++ slot( kind ).written

			this.written.splice( 0, this.written.filter( at => at < to ).length )
			this.extra.splice( 0, this.extra.filter( ([ at ])=> at < to ).length )
			this.samples.splice( 0, this.samples.filter( ([ seen ])=> seen < to ).length )

			return {
				written,
				shared,
				hops: Object.fromEntries( Object.keys( latency ).map( hops => [ hops, {
					delivered: delivered[ Number( hops ) ],
					sketch: $bog_bazabench_limit_sketch( latency[ Number( hops ) ] ),
				} ] ) ),
				kinds: Object.fromEntries( Object.entries( other ).map( ([ kind, one ])=> [ kind, {
					written: one.written,
					delivered: one.delivered,
					sketch: $bog_bazabench_limit_sketch( one.latency ),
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
					if( this.text( command, 'shared' ) ) this.base().keep([ this.text( command, 'shared' ) ])
					this.load({
						agents: this.num( command, 'agents' ),
						interval: this.num( command, 'interval' ),
						per_land: this.num( command, 'per_land' ),
						start: started,
						lands: this.list( command, 'lands' ),
						shared: this.text( command, 'shared' ),
						every: this.num( command, 'every' ),
						who: this.text( command, 'who' ),
						bytes: this.num( command, 'bytes' ) || 0,
						bytes_min: this.num( command, 'bytes_min' ) || 0,
						photo_every: this.num( command, 'photo_every' ) || 0,
						photo: this.num( command, 'photo' ) || 0,
						photo_min: this.num( command, 'photo_min' ) || 0,
						heavy: this.num( command, 'heavy' ) || 0,
						heavy_at: this.num( command, 'heavy_at' ) || 0,
					})
					return { started }
				}
				case 'limit_read': return this.read(
					this.list( command, 'near' ),
					this.list( command, 'far' ),
					this.num( command, 'hops' ),
					this.text( command, 'shared' ),
					this.list( command, 'shared_hops' ).map( Number ),
				)
				case 'limit_take': return this.take( this.num( command, 'from' ), this.num( command, 'to' ) )
			}
			return super.command( command, started )
		}

	}

}
