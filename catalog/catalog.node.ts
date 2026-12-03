namespace $ {

	export class $bog_bazabench_catalog extends $bog_bazabench_scenario {

		readers() {
			return this.num( 'readers', 10 )
		}

		items() {
			return this.num( 'items', 100 )
		}

		rounds() {
			return this.num( 'rounds', 10 )
		}

		changes() {
			return this.num( 'changes', 10 )
		}

		layout() {
			return this.arg( 'layout', 'node' ) as 'node' | 'area'
		}

		tags() {
			return { layout: this.layout() }
		}

		Writer() {
			return this.Client( 0 )
		}

		Reader( index: number ) {
			return this.Client( index + 1 )
		}

		reader_list() {
			return Array.from( { length: this.readers() }, ( _, index )=> this.Reader( index ) )
		}

		@ $mol_action
		fill() {
			const filled = this.Writer().call({ cmd: 'catalog_fill', items: this.items(), layout: this.layout() }) as $bog_bazabench_client_saved & { land: string }
			this.report( 'fill', { items: this.items(), ms: filled.saved - filled.started } )
			return filled.land
		}

		@ $mol_action
		open( land: string ) {
			const started = $mol_wire_sync( Date ).now()
			const opened = { cmd: 'catalog_opened', land, items: this.items() }
			const seen = $mol_wire_race( ... this.reader_list().map( reader => ()=> reader.wait( opened, 60000, 50 ) ) )
			const times = seen.map( stamp => stamp - started )
			this.report( 'open', { items: this.items(), ... $bog_bazabench_stats( times ) } )
			return times
		}

		@ $mol_action
		round( land: string, round: number ) {

			const priced = { cmd: 'catalog_repriced', land, from: round % this.items(), count: 1, base: 1000 + round }
			$mol_wire_race( ... this.reader_list().map( reader => ()=> reader.call( priced ) ) )

			const written = this.Writer().call({ ... priced, cmd: 'catalog_reprice' }) as $bog_bazabench_client_saved
			const seen = $mol_wire_race( ... this.reader_list().map( reader => ()=> reader.wait( priced, 30000, 50 ) ) )
			const times = seen.map( stamp => stamp - written.started )

			this.report( 'update', { round, write: written.saved - written.started, ... $bog_bazabench_stats( times ) } )
			return times
		}

		@ $mol_action
		come( index: number, ... waits: $bog_bazabench_command[] ) {
			const started = this.Reader( index ).start()
			for( const wait of waits ) this.Reader( index ).call( wait )
			return started
		}

		@ $mol_action
		back( land: string ) {

			const readers = this.reader_list()
			const changes = Math.min( this.changes(), this.items() )
			$mol_wire_race( ... readers.map( reader => ()=> reader.stop() ) )

			const opened = { cmd: 'catalog_opened', land, items: this.items() }
			const repriced = { cmd: 'catalog_repriced', land, from: 0, count: changes, base: 5000 }
			this.Writer().call({ ... repriced, cmd: 'catalog_reprice' })

			const started = $mol_wire_race( ... readers.map( ( _, index )=> ()=> this.come( index, opened, repriced ) ) )

			const shown = $mol_wire_race( ... readers.map( reader => ()=> reader.wait( opened, 60000, 20 ) ) )
			const caught = $mol_wire_race( ... readers.map( reader => ()=> reader.wait( repriced, 60000, 50 ) ) )

			const show = shown.map( ( stamp, index )=> stamp - started[ index ] )
			const caught_up = caught.map( ( stamp, index )=> stamp - started[ index ] )

			this.report( 'back', { changes, show: $bog_bazabench_stats( show ), caught: $bog_bazabench_stats( caught_up ) } )
			return { show, caught: caught_up }
		}

		@ $mol_action
		run() {

			this.Writer().ready()
			$mol_wire_race( ... this.reader_list().map( reader => ()=> reader.ready( 60000 ) ) )

			const land = this.fill()
			const open = this.open( land )
			const updates = Array.from( { length: this.rounds() }, ( _, round )=> this.round( land, round ) )
			const back = this.back( land )

			for( const master of this.masters() ) {
				const mine = ( _: number, reader: number )=> this.master_of( reader + 1 ) === master
				this.report( 'master', {
					master,
					open: $bog_bazabench_stats( open.filter( mine ) ),
					update: $bog_bazabench_stats( updates.flatMap( times => times.filter( mine ) ) ),
					show: $bog_bazabench_stats( back.show.filter( mine ) ),
					caught: $bog_bazabench_stats( back.caught.filter( mine ) ),
				} )
			}

			this.report( 'summary', {
				readers: this.readers(),
				masters: this.masters().length,
				items: this.items(),
				open: $bog_bazabench_stats( open ),
				update: $bog_bazabench_stats( updates.flat() ),
				changes: Math.min( this.changes(), this.items() ),
				show: $bog_bazabench_stats( back.show ),
				caught: $bog_bazabench_stats( back.caught ),
			} )

		}

	}

}
