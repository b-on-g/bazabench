namespace $ {

	export class $bog_bazabench_catalog_client extends $mol_object2 {

		Shop( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $bog_bazabench_catalog_shop )
		}

		products( land: string ) {
			return this.Shop( land ).Products()?.remote_list() ?? []
		}

		lands( land: string ) {
			return [ ... new Set([ land, ... this.products( land ).map( product => product.land().link().str ) ]) ]
		}

		fill( items: number, layout: 'node' | 'area' ) {

			this.$.$giper_baza_auth.current().pass()
			const land = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]])
			const list = land.Data( $bog_bazabench_catalog_shop ).Products( null )!

			const products = Array.from( { length: items }, ( _, index )=> {
				const product = list.make( layout === 'area' ? land : null )
				product.Title( null )!.val( `Товар ${ index }` )
				product.Price( null )!.val( 100 + index )
				product.Description( null )!.val( `Описание товара ${ index } для замера каталога` )
				product.Image( null )!.val( `https://example.com/${ index }.jpg` )
				product.Stock( null )!.val( index % 50 )
				return product
			} )

			return [ ... new Set([ land, ... products.map( product => product.land() ) ]) ]
		}

		reprice( land: string, from: number, count: number, base: number ) {
			const products = this.products( land ).slice( from, from + count )
			for( const [ index, product ] of products.entries() ) product.Price( null )!.val( base + index )
			return [ ... new Set( products.map( product => product.land() ) ) ]
		}

		opened( land: string, items: number ) {
			const products = this.products( land )
			if( products.length < items ) return false
			return products.every( product => product.land().sync() && product.Price()?.val() !== undefined )
		}

		repriced( land: string, from: number, count: number, base: number ) {
			const products = this.products( land ).slice( from, from + count )
			if( products.length < count ) return false
			return products.every( ( product, index )=> product.land().sync() && product.Price()?.val() === base + index )
		}

	}

}
