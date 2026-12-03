namespace $ {

	export type $bog_bazabench_command = { cmd: string } & Record< string, string | number >

	export class $bog_bazabench_client extends $mol_object2 {

		@ $mol_mem
		lands( next = [] as readonly string[] ) {
			return next
		}

		@ $mol_mem
		waits( next = [] as readonly string[] ) {
			return next
		}

		@ $mol_mem
		Catalog() {
			return new $bog_bazabench_catalog_client
		}

		@ $mol_mem
		Collab() {
			return new $bog_bazabench_collab_client
		}

		@ $mol_mem
		Slot() {
			return new $bog_bazabench_slot_client
		}

		@ $mol_mem
		Monitor() {
			return new $bog_bazabench_monitor_client
		}

		@ $mol_mem
		arbiter( next = null as null | { requests: string, schedule: string } ) {
			return next
		}

		@ $mol_mem
		arbitrate() {
			const arbiter = this.arbiter()
			if( !arbiter ) return null
			return this.Slot().arbitrate( arbiter.requests, arbiter.schedule )
		}

		Land( link: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( link ) )
		}

		@ $mol_mem
		auto() {
			$mol_wire_watch()
			this.$.$giper_baza_glob.yard().sync()
			for( const link of this.lands() ) this.Land( link ).sync()
			this.arbitrate()
			for( const wait of this.waits() ) this.seen( wait )
			return null
		}

		@ $mol_mem_key
		seen( wait: string ): number | null {
			const prev = $mol_wire_probe( ()=> this.seen( wait ) )
			if( prev ) return prev
			return this.check( JSON.parse( wait ) ) ? Date.now() : null
		}

		check( wait: $bog_bazabench_command ) {
			switch( wait.cmd ) {
				case 'watch': return this.Land( String( wait.land ) ).Data( $giper_baza_dict ).dive( String( wait.key ), $giper_baza_atom_text )?.val() === wait.value
				case 'catalog_opened': return this.Catalog().opened( String( wait.land ), Number( wait.items ) )
				case 'catalog_repriced': return this.Catalog().repriced( String( wait.land ), Number( wait.from ), Number( wait.count ), Number( wait.base ) )
				case 'collab_opened': return this.Collab().opened( String( wait.land ), Number( wait.items ) )
				case 'collab_has': return this.Collab().has( String( wait.land ), JSON.parse( String( wait.edits ) ) )
				case 'slot_ready': return this.Slot().writable( String( wait.requests ) )
				case 'monitor_ready': return this.Monitor().writable( String( wait.board ) )
				case 'monitor_fresh': return this.Monitor().fresh( String( wait.board ), Number( wait.agents ), Number( wait.tick ) )
				case 'slot_decided': return this.Slot().winner( String( wait.schedule ), Number( wait.slot ) ) !== null
			}
			return $mol_fail( new Error( `Нечего ждать в ${ wait.cmd }` ) )
		}

		keep( links: readonly string[] ) {
			const lands = new Set([ ... this.lands(), ... links ])
			if( lands.size === this.lands().length ) return
			for( const link of links ) this.Land( link ).persisted( true )
			this.lands([ ... lands ])
		}

		wait( command: $bog_bazabench_command ) {
			const wait = JSON.stringify( command )
			if( !this.waits().includes( wait ) ) this.waits([ ... this.waits(), wait ])
			return this.seen( wait )
		}

		save( lands: readonly $giper_baza_land[] ) {
			this.keep( lands.map( land => land.link().str ) )
			for( const land of lands ) land.units_saving()
			return { saved: Date.now() }
		}

		@ $mol_action
		write( land: string, key: string, value: string ) {
			this.Land( land ).Data( $giper_baza_dict ).dive( key, $giper_baza_atom_text, null )!.val( value )
			return [ this.Land( land ) ]
		}

		@ $mol_action
		command( command: $bog_bazabench_command ) {

			const started = $mol_wire_sync( Date ).now()
			const text = ( name: string )=> String( command[ name ] )
			const num = ( name: string )=> Number( command[ name ] )

			switch( command.cmd ) {
				case 'ping': return true
				case 'make': {
					this.$.$giper_baza_auth.current().pass()
					const link = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]]).link().str
					this.keep([ link ])
					return link
				}
				case 'write': return { ... this.save( this.write( text( 'land' ), text( 'key' ), text( 'value' ) ) ), started }
				case 'catalog_fill': {
					const lands = this.Catalog().fill( num( 'items' ), text( 'layout' ) as 'node' | 'area' )
					return { land: lands[ 0 ].link().str, ... this.save( lands ), started }
				}
				case 'catalog_reprice': return { ... this.save( this.Catalog().reprice( text( 'land' ), num( 'from' ), num( 'count' ), num( 'base' ) ) ), started }
				case 'catalog_opened':
				case 'catalog_repriced': this.keep( this.Catalog().lands( text( 'land' ) ) ); return this.wait( command )
				case 'watch': return this.wait( command )
				case 'collab_fill': {
					const land = this.Collab().fill( num( 'items' ) )
					return { land: land.link().str, ... this.save([ land ]), started }
				}
				case 'collab_edit': return { ... this.save([ this.Collab().edit( text( 'land' ), JSON.parse( text( 'edits' ) ) ) ]), started }
				case 'monitor_board': {
					const board = this.Monitor().create()
					return { board: board.link().str, ... this.save([ board ]), started }
				}
				case 'monitor_ready': this.keep([ text( 'board' ) ]); return this.wait( command )
				case 'monitor_join': return { ... this.save( this.Monitor().join( text( 'board' ), text( 'host' ), num( 'agents' ), text( 'layout' ) as 'shared' | 'agent' | 'host' ) ), started }
				case 'monitor_tick': return { ... this.save( this.Monitor().tick( text( 'board' ), num( 'tick' ) ) ), started }
				case 'monitor_fresh': this.keep( this.Monitor().lands( text( 'board' ) ) ); return this.wait( command )
				case 'slot_setup': {
					const [ schedule, requests ] = this.Slot().setup( num( 'slots' ) )
					this.keep([ schedule.link().str, requests.link().str ])
					this.arbiter({ requests: requests.link().str, schedule: schedule.link().str })
					return { ... this.arbiter()!, ... this.save([ schedule, requests ]), started }
				}
				case 'slot_request': this.keep([ text( 'schedule' ) ]); return { ... this.save([ this.Slot().request( text( 'requests' ), text( 'key' ), num( 'slot' ) ) ]), started }
				case 'slot_decided': this.keep([ text( 'schedule' ) ]); return this.wait( command )
				case 'slot_ready': this.keep([ text( 'requests' ) ]); return this.wait( command )
				case 'slot_winner': return this.Slot().winner( text( 'schedule' ), num( 'slot' ) )
				case 'slot_forge': return this.Slot().forge( text( 'schedule' ), num( 'slot' ), text( 'key' ) )
				case 'collab_read': return this.Collab().read( text( 'land' ), num( 'index' ), text( 'field' ) as $bog_bazabench_collab_edit[ 'field' ] )
				case 'collab_opened':
				case 'collab_has': this.keep([ text( 'land' ) ]); return this.wait( command )
			}

			return $mol_fail( new Error( `Нет команды ${ command.cmd }` ) )
		}

	}

}
