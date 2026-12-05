namespace $.$$ {

	function flat( line: object, prefix = '' ): Record< string, string | number | boolean | null > {
		return Object.fromEntries( Object.entries( line ).flatMap( ([ key, value ]) => {
			const name = prefix + key
			if( Array.isArray( value ) ) return [[ name, value.length ]]
			if( value && typeof value === 'object' ) return Object.entries( flat( value, name + '.' ) )
			return [[ name, value as string | number | boolean | null ]]
		} ) )
	}

	export class $bog_bazabench_scene extends $.$bog_bazabench_scene {

		notes_text() {
			return this.notes().map( note => '- ' + note ).join( '\n' )
		}

		@ $mol_mem
		table_rows() {
			return ( this.lines() as Record< string, unknown >[] ).map( ({ client, ... line }) => {
				if( line.scenario === this.scenario() ) delete line.scenario
				return flat( line )
			} )
		}

		records() {
			return Object.fromEntries( this.table_rows().map( ( row, index )=> [ String( index ), row ] ) )
		}

		col_ids() {
			return [ ... new Set([ 'phase', ... this.table_rows().flatMap( row => Object.keys( row ) ) ]) ]
		}

	}

}
