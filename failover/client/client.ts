namespace $ {

	export class $bog_bazabench_failover_client extends $bog_bazabench_part {

		has( land: string, count: number ) {
			const dict = this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $giper_baza_dict )
			for( let index = 0; index < count; ++ index ) {
				if( dict.dive( `v${ index }`, $giper_baza_atom_text )?.val() !== String( index ) ) return false
			}
			return true
		}

		command( command: $bog_bazabench_command, started: number ) {
			if( command.cmd !== 'failover_has' ) return super.command( command, started )
			this.base().keep([ this.text( command, 'land' ) ])
			return this.base().wait( command )
		}

		check( wait: $bog_bazabench_command ) {
			if( wait.cmd !== 'failover_has' ) return super.check( wait )
			return this.has( this.text( wait, 'land' ), this.num( wait, 'count' ) )
		}

	}

}
