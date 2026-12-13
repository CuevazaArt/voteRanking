import pytest

from voteranking_indexer.config import ensure_test_network


def test_testnet_allowed():
    url = "https://s.altnet.rippletest.net:51234"
    assert ensure_test_network(url) == url


@pytest.mark.parametrize("url", ["https://xrplcluster.com", "https://s1.ripple.com:51234"])
def test_mainnet_rejected(url):
    with pytest.raises(SystemExit):
        ensure_test_network(url)
