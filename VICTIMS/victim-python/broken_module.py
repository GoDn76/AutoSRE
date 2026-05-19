def get_api_key():
    fake_config = {"user": "admin"}
    api_key = fake_config["stripe_api_key"]  # KeyError
    return {"key": api_key}
