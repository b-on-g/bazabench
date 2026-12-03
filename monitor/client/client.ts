namespace $ {

	export class $bog_bazabench_monitor_client extends $mol_object2 {

		Board( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $bog_bazabench_monitor_board )
		}

		checks( board: string ) {
			return this.Board( board ).Checks()?.remote_list() ?? []
		}

		@ $mol_mem_key
		mine( board: string, next = [] as readonly string[] ) {
			$mol_wire_solid()
			return next
		}

		create() {
			this.$.$giper_baza_auth.current().pass()
			const land = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]])
			land.Data( $bog_bazabench_monitor_board ).Checks( null )
			return land
		}

		writable( board: string ) {
			return this.Board( board ).can_change()
		}

		join( board: string, host: string, agents: number, layout: 'shared' | 'agent' | 'host' ) {

			const list = this.Board( board ).Checks( null )!
			const own = layout === 'host' ? this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_read ]]) : null

			const checks = Array.from( { length: agents }, ( _, index )=> {
				const check = own
					? own.Pawn( $bog_bazabench_monitor_check ).Head( own.self_make( index + 1 ) )
					: list.make( layout === 'agent' ? [[ null, $giper_baza_rank_read ]] : null )
				check.Agent( null )!.val( `${ host }a${ index }` )
				check.Target( null )!.val( `https://site${ index }.example/` )
				check.Tick( null )!.val( 0 )
				return check
			} )

			if( own ) list.splice( checks.map( check => check.link() ) )

			this.mine( board, checks.map( check => check.link().str ) )
			return [ ... new Set([ this.Board( board ).land(), ... checks.map( check => check.land() ) ]) ]
		}

		tick( board: string, tick: number ) {
			const checks = this.mine( board ).map( link => this.$.$giper_baza_glob.Pawn( new $giper_baza_link( link ), $bog_bazabench_monitor_check ) )
			for( const check of checks ) {
				check.Latency( null )!.val( 20 + ( tick * 7 + check.link().str.length ) % 200 )
				check.Status( null )!.val( tick % 10 ? 'up' : 'slow' )
				check.Tick( null )!.val( tick )
			}
			return [ ... new Set( checks.map( check => check.land() ) ) ]
		}

		fresh( board: string, agents: number, tick: number ) {
			const checks = this.checks( board )
			if( checks.length < agents ) return false
			return checks.every( check => check.land().sync() && ( check.Tick()?.val() ?? -1 ) >= tick )
		}

		lands( board: string ) {
			return [ ... new Set([ board, ... this.checks( board ).map( check => check.land().link().str ) ]) ]
		}

	}

}
