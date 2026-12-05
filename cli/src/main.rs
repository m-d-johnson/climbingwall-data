use handlebars::Handlebars;
use reqwest::blocking;
use serde_json::{Map, Value};
use std::error::Error;
use std::fs::File;
use std::path::Path;
use std::{fs, io};

const WALLS_URL: &str =
    "https://raw.githubusercontent.com/m-d-johnson/climbingwall-data/main/walls.json";

const TEMPLATE: &str = r#####"Name: {{name}}
Contact: {{telephone}} or {{email}}
{{latitude}}, {{longitude}}
"#####;

fn main() -> Result<(), Box<dyn Error>> {
    // Fetch the JSON data
    let response = blocking::get(WALLS_URL)?;
    let mut out = File::create("walls.json")?;
    io::copy(&mut response.bytes()?.as_ref(), &mut out)?;

    // Read the file and parse JSON
    let json = read_walls(Path::new("./walls.json"));

    match render_walls(&json)? {
        Some(blocks) => {
            for rendered in blocks {
                // Print the rendered output
                println!("{}", rendered);
            }
        }
        None => println!("Unexpected JSON format."),
    }

    Ok(())
}

/// Read and parse the walls file, panicking with the original messages on failure.
fn read_walls(path: &Path) -> Value {
    let data = fs::read_to_string(path).expect("Unable to read file");
    serde_json::from_str(&data).expect("JSON does not have correct format.")
}

/// The template context for one wall, with placeholders for missing fields.
fn wall_context(item: &Value) -> Map<String, Value> {
    let field = |section: Option<&str>, key: &str, missing: &str| -> Value {
        let parent = match section {
            Some(s) => item.get(s),
            None => Some(item),
        };
        Value::String(
            parent
                .and_then(|p| p.get(key))
                .and_then(Value::as_str)
                .unwrap_or(missing)
                .to_string(),
        )
    };

    let mut context = Map::new();
    context.insert("name".to_string(), field(None, "name", "No name available"));
    context.insert(
        "telephone".to_string(),
        field(
            Some("contact_details"),
            "telephone",
            "No telephone number available",
        ),
    );
    context.insert(
        "email".to_string(),
        field(Some("contact_details"), "email", "No email available"),
    );
    context.insert(
        "latitude".to_string(),
        field(Some("location"), "latitude", "No latitude available"),
    );
    context.insert(
        "longitude".to_string(),
        field(Some("location"), "longitude", "No longitude available"),
    );
    context
}

/// Render one summary block per wall, or `None` if the JSON is not an array.
fn render_walls(json: &Value) -> Result<Option<Vec<String>>, Box<dyn Error>> {
    let Value::Array(items) = json else {
        return Ok(None);
    };

    let mut handlebars = Handlebars::new();
    handlebars.register_template_string("climbing_wall", TEMPLATE)?;

    let mut blocks = Vec::with_capacity(items.len());
    for item in items {
        blocks.push(handlebars.render("climbing_wall", &wall_context(item))?);
    }
    Ok(Some(blocks))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::path::PathBuf;

    fn temp_path(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("walldata-test-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        dir.join(name)
    }

    #[test]
    fn renders_a_complete_wall() {
        let walls = json!([{
            "name": "Test Wall",
            "location": {"latitude": "51.5", "longitude": "-0.1"},
            "contact_details": {"telephone": "01234 567890", "email": "hello@example.test"}
        }]);

        let blocks = render_walls(&walls).unwrap().unwrap();

        assert_eq!(
            blocks,
            vec!["Name: Test Wall\nContact: 01234 567890 or hello@example.test\n51.5, -0.1\n"]
        );
    }

    #[test]
    fn missing_fields_get_placeholders() {
        let blocks = render_walls(&json!([{}])).unwrap().unwrap();

        assert_eq!(
            blocks[0],
            "Name: No name available\n\
             Contact: No telephone number available or No email available\n\
             No latitude available, No longitude available\n"
        );
    }

    #[test]
    fn non_string_values_count_as_missing() {
        // Numeric coordinates and a null phone are not strings, so they fall back too.
        let ctx = wall_context(&json!({
            "name": "Numbers",
            "location": {"latitude": 51.5, "longitude": -0.1},
            "contact_details": {"telephone": null, "email": "a@example.test"}
        }));

        assert_eq!(ctx["latitude"], "No latitude available");
        assert_eq!(ctx["longitude"], "No longitude available");
        assert_eq!(ctx["telephone"], "No telephone number available");
        assert_eq!(ctx["email"], "a@example.test");
    }

    #[test]
    fn empty_strings_are_kept_not_replaced() {
        let ctx = wall_context(&json!({"name": "", "contact_details": {"email": ""}}));

        assert_eq!(ctx["name"], "");
        assert_eq!(ctx["email"], "");
    }

    #[test]
    fn one_block_per_wall_in_order() {
        let walls = json!([{"name": "First"}, {"name": "Second"}, {"name": "Third"}]);

        let blocks = render_walls(&walls).unwrap().unwrap();

        let names: Vec<&str> = blocks.iter().map(|b| b.lines().next().unwrap()).collect();
        assert_eq!(names, ["Name: First", "Name: Second", "Name: Third"]);
    }

    #[test]
    fn empty_array_renders_nothing() {
        assert_eq!(render_walls(&json!([])).unwrap(), Some(vec![]));
    }

    #[test]
    fn non_array_json_is_rejected() {
        assert_eq!(render_walls(&json!({"walls": []})).unwrap(), None);
        assert_eq!(render_walls(&json!("walls")).unwrap(), None);
    }

    #[test]
    fn read_walls_parses_the_file() {
        let path = temp_path("walls.json");
        fs::write(&path, r#"[{"name": "Saved"}]"#).unwrap();

        assert_eq!(read_walls(&path), json!([{"name": "Saved"}]));
    }

    #[test]
    #[should_panic(expected = "JSON does not have correct format.")]
    fn read_walls_panics_on_invalid_json() {
        let path = temp_path("invalid.json");
        fs::write(&path, "not json").unwrap();
        read_walls(&path);
    }

    #[test]
    #[should_panic(expected = "Unable to read file")]
    fn read_walls_panics_on_missing_file() {
        read_walls(&temp_path("does-not-exist.json"));
    }

    #[test]
    fn every_wall_in_the_dataset_renders_without_placeholders() {
        // The dataset this tool downloads from main, checked from the working tree.
        let json: Value = serde_json::from_str(include_str!("../../walls.json")).unwrap();
        let blocks = render_walls(&json)
            .unwrap()
            .expect("walls.json is an array");

        assert!(!blocks.is_empty());
        for block in &blocks {
            // Every field the CLI shows is present as a string ("" when unknown).
            assert!(!block.contains(" available"), "{block}");
            assert!(
                !block.starts_with("Name: \n"),
                "wall without a name: {block}"
            );

            // Coordinates are either both unknown or both a point in Great Britain.
            let coords = block.lines().nth(2).unwrap();
            if coords == ", " {
                continue;
            }
            let (lat, lon) = coords.split_once(", ").unwrap();
            let lat: f64 = lat.parse().unwrap_or_else(|_| panic!("latitude: {block}"));
            let lon: f64 = lon.parse().unwrap_or_else(|_| panic!("longitude: {block}"));
            assert!((49.0..61.0).contains(&lat), "{block}");
            assert!((-8.0..2.0).contains(&lon), "{block}");
        }
    }
}
