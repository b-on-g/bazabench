namespace $ {

	export class $bog_bazabench_suite extends $bog_bazabench_scenario {

		port() {
			return this.num( 'port', 9100 )
		}

		place() {
			if( this.$.$mol_state_arg.value( 'masters' ) ) return 'masters'
			return $node.fs.existsSync( this.stand_file( 'masters.json' ) ) ? 'servers' : 'local'
		}

		@ $mol_mem
		Stand() {
			$mol_wire_solid()
			return new $bog_bazabench_stand( 3, this.port(), process.cwd() )
		}

		masters() {
			if( this.place() !== 'local' ) return super.masters()
			return this.Stand().urls() as readonly string[]
		}

		parts() {
			const network = [ 'delivery', 'catalog', 'collab', 'monitor', 'slot' ]
			return this.place() === 'local' ? [ ... network, 'failover', 'stall' ] : network
		}

		@ $mol_mem
		Journal() {
			$mol_wire_solid()
			const out = this.arg( 'out', 'bog/bazabench/reports' )
			return $bog_bazabench_journal.make({
				dir: ()=> out === '-' ? '' : out,
				meta: ()=> ({
					label: this.place(),
					baza: this.baza(),
					place: this.place(),
					masters: this.masters(),
					scenarios: this.parts(),
					args: process.argv.slice( 3 ),
					machine: this.machine(),
				}),
			})
		}

		@ $mol_mem_key
		Part( name: string ) {
			const Scenario = $bog_bazabench_scenarios()[ name ]
			if( name === 'failover' || name === 'stall' ) return Scenario.make({ Journal: ()=> this.Journal() })
			const masters = this.masters()
			return Scenario.make({
				masters: ()=> masters,
				master_of: name === 'delivery'
					? ( index: number )=> masters[ ( index + 1 ) % masters.length ]
					: ( index: number )=> masters[ index % masters.length ],
				Journal: ()=> this.Journal(),
			})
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
		failed( name: string, message: string ) {
			this.Part( name ).report( 'error', { message } )
		}

		@ $mol_action
		part( name: string ) {
			const part = this.Part( name )
			try {
				part.go()
			} catch( error: any ) {
				if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
				this.failed( name, String( error?.message ?? error ) )
			}
			part.halt()
		}

		@ $mol_action
		free() {
			this.Stand().destructor()
			while( this.Stand().kids.some( ( _, index )=> this.Stand().alive( index ) ) ) this.$.$mol_wait_timeout( 50 )
			this.$.$mol_wait_timeout( 1000 )
		}

		@ $mol_action
		run() {

			this.Journal().file()
			if( this.place() === 'local' ) this.$.$mol_wait_timeout( 8000 )
			else this.wake()

			for( const name of this.parts() ) {
				if( name === 'failover' ) this.free()
				if( name === 'stall' ) this.$.$mol_wait_timeout( 3000 )
				this.part( name )
			}

		}

	}

}
