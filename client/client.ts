namespace $ {

	export type $bog_bazabench_command = { cmd: string } & Record< string, string | number >

	export class $bog_bazabench_client extends $mol_object2 {

		parts() {
			return {
				catalog: $bog_bazabench_catalog_client,
				collab: $bog_bazabench_collab_client,
				slot: $bog_bazabench_slot_client,
				monitor: $bog_bazabench_monitor_client,
				failover: $bog_bazabench_failover_client,
				limit: $bog_bazabench_limit_client,
			} as Record< string, typeof $bog_bazabench_part >
		}

		@ $mol_mem_key
		Part( name: string ) {
			$mol_wire_solid()
			return this.parts()[ name ].make({ base: $mol_const( this ) })
		}

		part( cmd: string ) {
			const name = cmd.split( '_' )[ 0 ]
			return name in this.parts() ? this.Part( name ) : null
		}

		@ $mol_mem
		lands( next = [] as readonly string[] ) {
			return next
		}

		@ $mol_mem
		waits( next = [] as readonly string[] ) {
			return next
		}

		Land( link: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( link ) )
		}

		@ $mol_mem
		auto() {
			$mol_wire_watch()
			this.$.$giper_baza_glob.yard().sync()
			for( const link of this.lands() ) this.Land( link ).sync()
			for( const name of Object.keys( this.parts() ) ) $mol_wire_probe( ()=> this.Part( name ) )?.auto()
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
			if( wait.cmd !== 'watch' ) return ( this.part( wait.cmd ) ?? $mol_fail( new Error( `Нечего ждать в ${ wait.cmd }` ) ) ).check( wait )
			return this.Land( String( wait.land ) ).Data( $giper_baza_dict ).dive( String( wait.key ), $giper_baza_atom_text )?.val() === wait.value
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

			switch( command.cmd ) {
				case 'ping': return true
				case 'make': {
					this.$.$giper_baza_auth.current().pass()
					const link = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]]).link().str
					this.keep([ link ])
					return link
				}
				case 'write': return { ... this.save( this.write( String( command.land ), String( command.key ), String( command.value ) ) ), started }
				case 'watch': return this.wait( command )
			}

			const part = this.part( command.cmd ) ?? $mol_fail( new Error( `Нет команды ${ command.cmd }` ) )
			return part.command( command, started )
		}

	}

}
