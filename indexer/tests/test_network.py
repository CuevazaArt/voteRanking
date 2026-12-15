import pytest

from voteranking_indexer.config import check_chains_and_node, ensure_test_network


def test_testnet_allowed():
    url = "https://s.altnet.rippletest.net:51234"
    assert ensure_test_network(url) == url


@pytest.mark.parametrize("url", ["https://xrplcluster.com", "https://s1.ripple.com:51234"])
def test_mainnet_rejected(url):
    with pytest.raises(SystemExit):
        ensure_test_network(url)


def test_one_node_reads_one_chain_of_its_own_network():
    testnet = "https://s.altnet.rippletest.net:51234"
    check_chains_and_node(("xrpl-testnet",), testnet)
    check_chains_and_node(("xrpl-devnet",), "https://s.devnet.rippletest.net:51234")
    # Dos cadenas sobre un solo nodo contarían cada pago dos veces.
    with pytest.raises(SystemExit):
        check_chains_and_node(("xrpl-testnet", "xrpl-devnet"), testnet)
    # El nodo de Devnet no puede guardar votos como si fueran de la Testnet.
    with pytest.raises(SystemExit):
        check_chains_and_node(("xrpl-testnet",), "https://s.devnet.rippletest.net:51234")
