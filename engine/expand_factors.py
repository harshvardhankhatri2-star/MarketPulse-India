import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

PATH = ROOT / "economic-factors.json"

factors = json.loads(
    PATH.read_text(encoding="utf-8")
)


def sector(name, direction, reason):

    return {
        "name": name,
        "direction": direction,
        "reason": reason,
        "companies": []
    }


new_factors = {

    "gold": {

        "name": "Gold Futures",
        "unit": "%",

        "sectors": [

            sector(
                "Jewellery", 0,
                "Higher gold prices may increase inventory "
                "values but reduce jewellery affordability."
            ),

            sector(
                "NBFC", 0,
                "Gold-backed lenders may experience changes "
                "in collateral values and borrowing demand."
            )

        ]
    },

    "natural_gas": {

        "name": "Natural Gas Futures",
        "unit": "%",

        "sectors": [

            sector(
                "Gas Producers", 1,
                "Higher realised gas prices may benefit "
                "producers, subject to contracts and regulation."
            ),

            sector(
                "Chemicals", -1,
                "Higher gas prices may increase feedstock "
                "and production expenses."
            ),

            sector(
                "Fertilizers", 0,
                "Higher gas costs may increase production "
                "expenses, depending on subsidy arrangements."
            )

        ]
    },

    "silver": {

        "name": "Silver Futures",
        "unit": "%",

        "sectors": [

            sector(
                "Metals", 0,
                "Effects depend on whether companies produce "
                "silver or consume it as an industrial input."
            ),

            sector(
                "Solar Equipment", -1,
                "Higher silver prices may increase certain "
                "photovoltaic manufacturing costs."
            )

        ]
    },

    "copper": {

        "name": "Copper Futures",
        "unit": "%",

        "sectors": [

            sector(
                "Copper Producers", 1,
                "Higher realised copper prices may improve "
                "producer revenues."
            ),

            sector(
                "Capital Goods", -1,
                "Copper-intensive manufacturers may face "
                "higher material costs."
            ),

            sector(
                "Consumer Durables", -1,
                "Electrical appliances may become more "
                "expensive to manufacture."
            )

        ]
    },

    "us_yield": {

        "name": "US 10-Year Treasury Yield",
        "unit": "bps",

        "sectors": [

            sector(
                "Information Technology", 0,
                "Higher global discount rates may pressure "
                "valuations, while demand and currency "
                "effects may offset the impact."
            ),

            sector(
                "Real Estate", 0,
                "Global financing conditions and capital "
                "flows may affect interest-sensitive assets."
            ),

            sector(
                "Banking", 0,
                "Global yield movements may influence "
                "capital flows and funding conditions."
            )

        ]
    },

    "dollar_index": {

        "name": "Dollar Index",
        "unit": "%",

        "sectors": [

            sector(
                "Information Technology", 0,
                "A stronger dollar may influence export "
                "revenues, but USD/INR and hedging determine "
                "the actual effect."
            ),

            sector(
                "Oil Marketing", 0,
                "Dollar strength may affect commodity "
                "import costs and exchange rates."
            ),

            sector(
                "Metals", 0,
                "Dollar strength may influence global "
                "commodity demand and prices."
            )

        ]
    },

    "india_vix": {

        "name": "India VIX",
        "unit": "%",

        "sectors": [

            sector(
                "Banking", 0,
                "Rising implied volatility indicates increased "
                "expected market uncertainty, not a guaranteed "
                "direction of bank share prices."
            ),

            sector(
                "Financial Services", 0,
                "Volatility may affect trading activity, "
                "valuations and risk appetite differently."
            )

        ]
    }

}

factors.update(new_factors)

PATH.write_text(
    json.dumps(factors, indent=4, ensure_ascii=False),
    encoding="utf-8"
)

print("Economic knowledge base updated.")
print("Total factors:", len(factors))