package org.godn.localautosre;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class LocalAutoSreApplication {

    public static void main(String[] args) {
        SpringApplication.run(LocalAutoSreApplication.class, args);
    }

}
