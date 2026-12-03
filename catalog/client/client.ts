namespace $ {

	export class $bog_bazabench_catalog_client extends $mol_object2 {

		Shop( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $bog_bazabench_catalog_shop )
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

		product( land: string, index: number ) {
			return this.Shop( land ).Products()?.remote_list()[ index ] ?? null
		}

		price( land: string, index: number, value: number ) {
			this.product( land, index )!.Price( null )!.val( value )
			return this.product( land, index )!.land()
		}

		opened( land: string, items: number ) {
			const products = this.Shop( land ).Products()?.remote_list() ?? []
			if( products.length < items ) return false
			return products.every( product => product.land().sync() && product.Price()?.val() !== undefined )
		}

		priced( land: string, index: number, value: number ) {
			const product = this.product( land, index )
			product?.land().sync()
			return product?.Price()?.val() === value
		}

	}

}
