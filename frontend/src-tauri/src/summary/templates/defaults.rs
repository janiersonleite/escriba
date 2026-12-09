/// Embedded default templates using compile-time inclusion
///
/// These templates are bundled into the binary and serve as fallbacks
/// when custom templates are not available.

/// Daily standup template for engineering/product teams
pub const DAILY_STANDUP: &str = include_str!("../../../templates/daily_standup.json");

/// Standard meeting notes template
pub const STANDARD_MEETING: &str = include_str!("../../../templates/standard_meeting.json");

/// Reunião padrão em português do Brasil
pub const REUNIAO_PADRAO_PTBR: &str = include_str!("../../../templates/reuniao_padrao_ptbr.json");

/// Ata de incidente do time Casper
pub const ATA_INCIDENTE_CASPER: &str = include_str!("../../../templates/ata_incidente_casper.json");

/// Registry of all built-in templates
///
/// Maps template identifiers to their embedded JSON content
pub fn get_builtin_templates() -> Vec<(&'static str, &'static str)> {
    vec![
        ("daily_standup", DAILY_STANDUP),
        ("standard_meeting", STANDARD_MEETING),
        ("reuniao_padrao_ptbr", REUNIAO_PADRAO_PTBR),
        ("ata_incidente_casper", ATA_INCIDENTE_CASPER),
    ]
}

/// Get a built-in template by identifier
///
/// # Arguments
/// * `id` - Template identifier (e.g., "daily_standup", "standard_meeting")
///
/// # Returns
/// The template JSON content if found, None otherwise
pub fn get_builtin_template(id: &str) -> Option<&'static str> {
    match id {
        "daily_standup" => Some(DAILY_STANDUP),
        "standard_meeting" => Some(STANDARD_MEETING),
        "reuniao_padrao_ptbr" => Some(REUNIAO_PADRAO_PTBR),
        "ata_incidente_casper" => Some(ATA_INCIDENTE_CASPER),
        _ => None,
    }
}

/// List all built-in template identifiers
pub fn list_builtin_template_ids() -> Vec<&'static str> {
    vec!["daily_standup", "standard_meeting", "reuniao_padrao_ptbr", "ata_incidente_casper"]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_builtin_templates_valid_json() {
        for (id, content) in get_builtin_templates() {
            let result = serde_json::from_str::<serde_json::Value>(content);
            assert!(
                result.is_ok(),
                "Built-in template '{}' contains invalid JSON: {:?}",
                id,
                result.err()
            );
        }
    }

    #[test]
    fn test_get_builtin_template() {
        assert!(get_builtin_template("daily_standup").is_some());
        assert!(get_builtin_template("standard_meeting").is_some());
        assert!(get_builtin_template("reuniao_padrao_ptbr").is_some());
        assert!(get_builtin_template("ata_incidente_casper").is_some());
        assert!(get_builtin_template("nonexistent").is_none());
    }
}
