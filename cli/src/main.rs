use handlebars::Handlebars;
use reqwest::blocking;
use serde_json::Value;
use std::error::Error;
use std::fs::File;
use std::{fs, io};

fn main() -> Result<(), Box<dyn Error>> {
    // Fetch the JSON data
    let url = "https://raw.githubusercontent.com/m-d-johnson/climbingwall-data/main/walls.json";
    let response = blocking::get(url)?;
    let mut out = File::create("walls.json")?;
    io::copy(&mut response.bytes()?.as_ref(), &mut out)?;

    // Read the file and parse JSON
    let data = fs::read_to_string("./walls.json").expect("Unable to read file");
    let json: Value = serde_json::from_str(&data).expect("JSON does not have correct format.");

    // Initialize Handlebars registry
    let mut handlebars = Handlebars::new();

    // Define the template
    let template = r#####"Name: {{name}}
Contact: {{telephone}} or {{email}}
{{latitude}}, {{longitude}}
"#####;

    // Register the template with Handlebars
    handlebars.register_template_string("climbing_wall", template)?;

    // Assuming the JSON is an array of objects
    if let Value::Array(items) = &json {
        for item in items {
            // Extracting fields
            let name = item
                .get("name")
                .and_then(Value::as_str)
                .unwrap_or("No name available");
            let latitude = item
                .get("location")
                .and_then(|loc| loc.get("latitude"))
                .and_then(Value::as_str)
                .unwrap_or("No latitude available");
            let longitude = item
                .get("location")
                .and_then(|loc| loc.get("longitude"))
                .and_then(Value::as_str)
                .unwrap_or("No longitude available");
            let telephone = item
                .get("contact_details")
                .and_then(|cd| cd.get("telephone"))
                .and_then(Value::as_str)
                .unwrap_or("No telephone number available");
            let email = item
                .get("contact_details")
                .and_then(|cd| cd.get("email"))
                .and_then(Value::as_str)
                .unwrap_or("No email available");

            // Create a context for Handlebars
            let mut context = serde_json::Map::new();
            context.insert("name".to_string(), Value::String(name.to_string()));
            context.insert(
                "telephone".to_string(),
                Value::String(telephone.to_string()),
            );
            context.insert("email".to_string(), Value::String(email.to_string()));
            context.insert("latitude".to_string(), Value::String(latitude.to_string()));
            context.insert(
                "longitude".to_string(),
                Value::String(longitude.to_string()),
            );

            // Render the template
            let rendered = handlebars.render("climbing_wall", &context)?;

            // Print the rendered output
            println!("{}", rendered);
        }
    } else {
        println!("Unexpected JSON format.");
    }

    Ok(())
}
