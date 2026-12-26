"""Tests for equipment parsing: enchantments, bonus lists, and transmogrifications."""
from custom_components.wow_blizzard.sensor import WoWDataUpdateCoordinator


def test_parse_equipment_enchantment_bonus_and_transmog():
    """Extract permanent enchantment_id, bonus_list, and transmog item ID while filtering invalid entries."""
    equipment = {
        "equipped_items": [
            {
                "slot": {"type": "MAIN_HAND", "name": "Main Hand"},
                "quality": {"type": "EPIC", "name": "Epic"},
                "name": "Thunderfury, Blessed Blade of the Windseeker",
                "item": {"id": 19019},
                "media": {"id": 19019},
                "level": {"value": 80},
                "enchantments": [
                    {
                        "display_string": "Sharpened +8 Damage",
                        "enchantment_id": 2506,
                        "enchantment_slot": {"id": 1, "type": "TEMPORARY"},
                    },
                    {
                        "display_string": "Enchanted: Crusader",
                        "enchantment_id": 1900,
                        "enchantment_slot": {"id": 0, "type": "PERMANENT"},
                    },
                ],
                "bonus_list": [6652, True, 0, -3, "bad", 1472],
                "transmog": {
                    "item": {"id": 32837, "name": "Warglaive of Azzinoth"},
                    "item_modified_appearance_id": 99999,
                },
            },
            {
                "slot": {"type": "HEAD", "name": "Head"},
                "quality": {"type": "RARE", "name": "Rare"},
                "name": "Plain Helm",
                "item": {"id": 1234},
                "enchantments": [
                    {
                        "enchantment_id": True,
                        "enchantment_slot": {"id": 0, "type": "PERMANENT"},
                    },
                    {
                        "enchantment_id": 0,
                        "enchantment_slot": {"id": 0, "type": "PERMANENT"},
                    },
                ],
                "bonus_list": [False, 0, -1],
                "transmog": {"item": {"id": -5, "name": "Invalid"}},
            },
            {
                "slot": {"type": "CHEST", "name": "Chest"},
                "quality": {"type": "UNCOMMON", "name": "Uncommon"},
                "name": "Tunic",
                "item": {"id": 5678},
            },
        ]
    }

    parsed = WoWDataUpdateCoordinator._parse_equipment(equipment)
    assert len(parsed) == 3

    weapon, helm, chest = parsed
    assert weapon["enchantment_id"] == 1900
    assert weapon["bonus_list"] == [6652, 1472]
    assert weapon["transmog"] == "Warglaive of Azzinoth"
    assert weapon["transmog_id"] == 32837

    assert helm["enchantment_id"] is None
    assert helm["bonus_list"] is None
    assert helm["transmog"] == "Invalid"
    assert helm["transmog_id"] is None

    assert chest["enchantment_id"] is None
    assert chest["bonus_list"] is None
    assert chest["transmog"] is None
    assert chest["transmog_id"] is None


def test_parse_equipment_forever_sample_items():
    """Verify parsing of real WoW Forever equipped items with permanent enchants and random affix bonus_list."""
    equipment = {
        "equipped_items": [
            {
                "item": {"id": 270000},
                "slot": {"type": "CHEST", "name": "Chest"},
                "quality": {"type": "UNCOMMON", "name": "Uncommon"},
                "name": "Apprentice Wizard's Gown",
                "level": {"value": 13},
                "enchantments": [
                    {
                        "display_string": "Enchanted: Intellect +2",
                        "source_item": {"name": "Enchant Chest - Minor Intellect", "id": 273462},
                        "enchantment_id": 24,
                        "enchantment_slot": {"id": 0, "type": "PERMANENT"},
                    }
                ],
            },
            {
                "item": {"id": 6537},
                "slot": {"type": "FEET", "name": "Feet"},
                "context": 0,
                "bonus_list": [12730],
                "quality": {"type": "UNCOMMON", "name": "Uncommon"},
                "name": "Willow Boots of Spirit",
                "level": {"value": 15},
            },
            {
                "item": {"id": 4308},
                "slot": {"type": "WRIST", "name": "Wrist"},
                "quality": {"type": "UNCOMMON", "name": "Uncommon"},
                "name": "Green Linen Bracers",
                "level": {"value": 12},
                "enchantments": [
                    {
                        "display_string": "Enchanted: Defense +3",
                        "source_item": {"name": "Enchant Bracer - Minor Deflect", "id": 273461},
                        "enchantment_id": 924,
                        "enchantment_slot": {"id": 0, "type": "PERMANENT"},
                    }
                ],
            },
            {
                "item": {"id": 859},
                "slot": {"type": "SHIRT", "name": "Shirt"},
                "quality": {"type": "COMMON", "name": "Common"},
                "name": "Fine Cloth Shirt",
                "transmog": {
                    "item": {"name": "Neophyte's Shirt", "id": 53},
                    "display_string": "Transmogrified to:\nNeophyte's Shirt",
                    "item_modified_appearance_id": 156054,
                },
            },
        ]
    }

    chest, feet, wrist, shirt = WoWDataUpdateCoordinator._parse_equipment(equipment)
    assert chest["item_id"] == 270000
    assert chest["enchantment_id"] == 24
    assert chest["bonus_list"] is None

    assert feet["item_id"] == 6537
    assert feet["enchantment_id"] is None
    assert feet["bonus_list"] == [12730]

    assert wrist["item_id"] == 4308
    assert wrist["enchantment_id"] == 924
    assert wrist["bonus_list"] is None

    assert shirt["item_id"] == 859
    assert shirt["item_level"] is None
    assert shirt["transmog"] == "Neophyte's Shirt"
    assert shirt["transmog_id"] == 53
