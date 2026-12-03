namespace $ {

	export class $bog_bazabench_catalog extends $mol_object {

		masters() {
			return [] as readonly string[]
		}

		readers() {
			return 10
		}

		items() {
			return 100
		}

		rounds() {
			return 10
		}

		layout(): 'node' | 'area' {
			return 'node'
		}

		kind(): $bog_bazabench_client_kind {
			return 'node'
		}

		@ $mol_mem
		Writer() {
			return $bog_bazabench_client_remote_make( this.kind(), this.masters()[ 0 ], 0 )
		}

		master_of( reader: number ) {
			return this.masters()[ reader % this.masters().length ]
		}

		@ $mol_mem_key
		Reader( index: number ) {
			return $bog_bazabench_client_remote_make( this.kind(), this.master_of( index ), index + 1 )
		}

		reader_list() {
			return Array.from( { length: this.readers() }, ( _, index )=> this.Reader( index ) )
		}

		report( phase: string, line: object ) {
			$bog_bazabench_report({ scenario: 'catalog', client: this.kind(), layout: this.layout(), phase, ... line })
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

			const priced = { cmd: 'catalog_priced', land, index: round % this.items(), value: 1000 + round }
			$mol_wire_race( ... this.reader_list().map( reader => ()=> reader.call( priced ) ) )

			const written = this.Writer().call({ ... priced, cmd: 'catalog_price' }) as $bog_bazabench_client_saved
			const seen = $mol_wire_race( ... this.reader_list().map( reader => ()=> reader.wait( priced, 30000, 50 ) ) )
			const times = seen.map( stamp => stamp - written.started )

			this.report( 'update', { round, write: written.saved - written.started, ... $bog_bazabench_stats( times ) } )
			return times
		}

		@ $mol_action
		run() {

			this.Writer().ready()
			$mol_wire_race( ... this.reader_list().map( reader => ()=> reader.ready( 60000 ) ) )

			const land = this.fill()
			const open = this.open( land )
			const updates = Array.from( { length: this.rounds() }, ( _, round )=> this.round( land, round ) )

			for( const master of this.masters() ) {
				const mine = ( _: number, reader: number )=> this.master_of( reader ) === master
				this.report( 'master', {
					master,
					open: $bog_bazabench_stats( open.filter( mine ) ),
					update: $bog_bazabench_stats( updates.flatMap( times => times.filter( mine ) ) ),
				} )
			}

			this.report( 'summary', {
				readers: this.readers(),
				masters: this.masters().length,
				items: this.items(),
				open: $bog_bazabench_stats( open ),
				update: $bog_bazabench_stats( updates.flat() ),
			} )

		}

	}

}
